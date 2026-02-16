import {
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { Branch } from 'src/branches/entities/branch.entity';
import { Category } from 'src/categories/entities/category.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Unit } from 'src/units/entities/unit.entity';
import { Currency } from 'src/currency/entities/currency.entity';
import { ProductItemService } from 'src/product_item/product_item.service';
import { PaginatedResult, PaginationDto } from '../common/dtos/pagination.dto';
import { BaseService } from '../common/services/base.service';
import { ProductItem } from 'src/product_item/entities/product_item.entity';
import { PRODUCT_CONSTANTS, PRODUCT_MESSAGES } from './products.constants';

@Injectable()
export class ProductsService extends BaseService<Product> {
  constructor(
    @Inject('PRODUCT_REPOSITORY')
    private productRepository: Repository<Product>,
    @Inject('BRANCH_REPOSITORY')
    private branchRepository: Repository<Branch>,
    @Inject('CATEGORY_REPOSITORY')
    private categoryRepository: Repository<Category>,
    @Inject('UNIT_REPOSITORY')
    private unitRepository: Repository<Unit>,
    @Inject('CURRENCY_REPOSITORY')
    private currencyRepository: Repository<Currency>,
    @Inject('PRODUCT_ITEM_REPOSITORY')
    private productItemRepository: Repository<ProductItem>,

    private productItemService: ProductItemService,
  ) {
    super(productRepository);
  }

  async create(createProductDto: CreateProductDto, userBranchId: number) {
    const existingProduct = await this.productRepository.findOne({
      where: { name: createProductDto.name },
    });
    if (existingProduct) {
      throw new ConflictException(PRODUCT_MESSAGES.ERROR.ALREADY_EXISTS);
    }

    const branch = await this.branchRepository.findOneBy({
      id: PRODUCT_CONSTANTS.MAIN_BRANCH_ID,
    });
    if (!branch) throw new NotFoundException(PRODUCT_MESSAGES.ERROR.BRANCH_NOT_FOUND);

    const category = await this.categoryRepository.findOne({
      where: { id: createProductDto.categoryId },
    });
    if (!category) {
      throw new NotFoundException(PRODUCT_MESSAGES.ERROR.CATEGORY_NOT_FOUND);
    }

    const currency = await this.currencyRepository.findOne({
      where: { id: createProductDto.currencyId },
    });
    if (!currency) {
      throw new NotFoundException(PRODUCT_MESSAGES.ERROR.CURRENCY_NOT_FOUND);
    }

    (createProductDto as any).branchId = PRODUCT_CONSTANTS.MAIN_BRANCH_ID;

    const product = this.productRepository.create(createProductDto);

    try {
      const newProduct = await this.productRepository.save(product);

      const productItems = [];

      if (createProductDto.productItems) {
        for (const itemDto of createProductDto.productItems) {
          const modifiedItemDto = {
            ...itemDto,
            product_id: newProduct.id,
          };

          const result = await this.productItemService.create(modifiedItemDto);
          productItems.push(result);
        }

        newProduct.productItems = productItems;
      }

      return newProduct;
    } catch (err) {
      throw new HttpException(
        err.message,
        err.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async findAll(
    paginationDto: PaginationDto,
    userBranchId: number,
  ): Promise<PaginatedResult> {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    const query = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.currency', 'currency')
      .where('product.branchId = :branchId', { branchId: userBranchId })
      .select([
        'product.id',
        'product.name',
        'product.nameAr',
        'category.id',
        'category.name',
        'currency.id',
        'currency.name',
        'currency.symbol',
      ])
      .skip(skip)
      .take(limit);

    const [data, total] = await query.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  async findOne(id: number, userBranchId: number) {
    const product = await this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.currency', 'currency')
      .leftJoinAndSelect('product.unit', 'unit')
      .leftJoinAndSelect('product.productItems', 'productItem')
      .leftJoinAndSelect('productItem.variationOptions', 'vo')
      .leftJoinAndSelect('vo.variation', 'v')
      .where('product.id = :id', { id })
      .andWhere('product.branchId = :branchId', { branchId: userBranchId })
      .select([
        'product',
        'category.id',
        'category.name',
        'category.nameAr',
        'currency.id',
        'currency.name',
        'currency.symbol',
        'unit.id',
        'unit.name',
        'productItem',
        'vo.id',
        'vo.value',
        'v.id',
        'v.name',
        'v.nameAr',
      ])
      .getOne();

    if (!product) {
      throw new NotFoundException(PRODUCT_MESSAGES.ERROR.NOT_FOUND_IN_BRANCH(id));
    }

    return product;
  }

  async update(id: number, updateProductDto: UpdateProductDto) {
    const product = await this.findProductByCondition(
      { id },
      PRODUCT_MESSAGES.ERROR.NOT_FOUND(id),
    );

    if (updateProductDto.categoryId) {
      const category = await this.categoryRepository.findOne({
        where: { id: updateProductDto.categoryId },
      });
      if (!category) {
        throw new NotFoundException(PRODUCT_MESSAGES.ERROR.CATEGORY_NOT_FOUND);
      }
      product.category = category;
      delete updateProductDto.categoryId;
    }

    if (updateProductDto.currencyId) {
      const currency = await this.currencyRepository.findOne({
        where: { id: updateProductDto.currencyId },
      });
      if (!currency) {
        throw new NotFoundException(PRODUCT_MESSAGES.ERROR.CURRENCY_NOT_FOUND);
      }
      product.currency = currency;
    }

    Object.assign(product, updateProductDto);
    await this.productRepository.save(product);

    return product;
  }

  async remove(id: number, userBranchId: number) {
    const product = await this.findProductByCondition(
      { id },
      PRODUCT_MESSAGES.ERROR.NOT_FOUND(id),
    );

    // Assuming branch info is available in the findProductByCondition relations
    if (product.branchId !== userBranchId) {
      throw new ConflictException(PRODUCT_MESSAGES.ERROR.BRANCH_MISMATCH_DELETE);
    }

    if (product.productItems && product.productItems.length > 0) {
      await this.productItemService.remove(id);
    }

    await this.productRepository.softDelete({ id });
    return product;
  }

  private async findProductByCondition(
    condition: object,
    errorMessage: string,
  ) {
    const product = await this.productRepository.findOne({
      where: condition,
      relations: ['productItems'],
    });
    if (!product) {
      throw new NotFoundException(errorMessage);
    }
    return product;
  }

  async getByCategory(categoryId: number, paginationDto: PaginationDto) {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    const [products, total] = await this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.currency', 'currency')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.productItems', 'productItem')
      .leftJoinAndSelect('productItem.variationOptions', 'vo')
      .leftJoinAndSelect('vo.variation', 'v')
      .where('product.categoryId = :categoryId', { categoryId })
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    return {
      data: products,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }
}