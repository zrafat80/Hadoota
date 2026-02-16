import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MoreThan, Repository } from 'typeorm';
import { ProductItem } from './entities/product_item.entity';
import { Product } from '../products/entities/product.entity';
import { CreateProductItemDto } from './dto/create-product_item.dto';
import { UpdateProductItemDto } from './dto/update-product_item.dto';
import { UpdateDamagedDto } from './dto/update-damaged.dto';
import { UpdateExpiredDto } from './dto/update-expired.dto';
import { VariationOption } from 'src/variation_option/entities/variation_option.entity';
import { Variation } from 'src/variation/entities/variation.entity';
import { Currency } from 'src/currency/entities/currency.entity';
import { Branch } from 'src/branches/entities/branch.entity';
import { Category } from 'src/categories/entities/category.entity';
import { Unit } from 'src/units/entities/unit.entity';
import { CloudinaryService } from 'src/cloudinary/cloudinary.service';
import { PaginatedResult, PaginationDto } from '../common/dtos/pagination.dto';
import {
  PRODUCT_ITEM_CONSTANTS,
  PRODUCT_ITEM_MESSAGES,
} from './product_item.constants';

@Injectable()
export class ProductItemService {
  constructor(
    @Inject('PRODUCT_ITEM_REPOSITORY')
    private productItemRepository: Repository<ProductItem>,
    @Inject('PRODUCT_REPOSITORY')
    private productRepository: Repository<Product>,
    @Inject('VARIATION_OPTION_REPOSITORY')
    private variationOptionRepository: Repository<VariationOption>,
    @Inject('BRANCH_REPOSITORY')
    private branchRepository: Repository<Branch>,
    @Inject('CATEGORY_REPOSITORY')
    private categoryRepository: Repository<Category>,
    @Inject('UNIT_REPOSITORY')
    private unitRepository: Repository<Unit>,
    @Inject('CURRENCY_REPOSITORY')
    private currencyRepository: Repository<Currency>,

    private cloudinaryService: CloudinaryService,
  ) {}

  async create(createProductItemDto: CreateProductItemDto) {
    const product = await this.productRepository.findOne({
      where: { id: createProductItemDto.productId },
    });

    if (!product) {
      throw new NotFoundException(
        PRODUCT_ITEM_MESSAGES.ERROR.PRODUCT_NOT_FOUND,
      );
    }

    const productItem = this.productItemRepository.create(createProductItemDto);

    return this.productItemRepository.manager.transaction(
      async (transactionalEntityManager) => {
        try {
          if (createProductItemDto.variationOptions?.length) {
            const variationNames = [
              ...new Set(
                createProductItemDto.variationOptions.map(
                  (opt) => opt.variation.name,
                ),
              ),
            ];

            const existingVariations = await transactionalEntityManager
              .getRepository(Variation)
              .createQueryBuilder('variation')
              .where('variation.name IN (:...names)', { names: variationNames })
              .getMany();

            const newVariationNames = variationNames.filter(
              (name) => !existingVariations.some((v) => v.name === name),
            );

            const newVariations = newVariationNames.map((name) =>
              transactionalEntityManager
                .getRepository(Variation)
                .create({ name }),
            );

            if (newVariations.length > 0) {
              await transactionalEntityManager
                .getRepository(Variation)
                .insert(newVariations);
            }

            const allVariations = [
              ...existingVariations,
              ...newVariations,
            ].reduce((acc, variation) => {
              acc.set(variation.name, variation);
              return acc;
            }, new Map<string, Variation>());

            const variationOptions = createProductItemDto.variationOptions.map(
              (opt) => {
                const variation = allVariations.get(opt.variation.name);
                if (!variation) {
                  throw new NotFoundException(
                    PRODUCT_ITEM_MESSAGES.ERROR.VARIATION_NOT_FOUND(
                      opt.variation.name,
                    ),
                  );
                }
                return transactionalEntityManager
                  .getRepository(VariationOption)
                  .create({
                    variation,
                    value: opt.value,
                  });
              },
            );

            productItem.variationOptions = await transactionalEntityManager
              .getRepository(VariationOption)
              .save(variationOptions);
          }

          const newProductItem =
            await transactionalEntityManager.save(productItem);
          return newProductItem;
        } catch (error) {
          if (
            PRODUCT_ITEM_CONSTANTS.ERROR_CODES.DUPLICATE_ENTRY.includes(
              error.code,
            )
          ) {
            throw new ConflictException(
              PRODUCT_ITEM_MESSAGES.ERROR.DUPLICATE_BARCODE(
                createProductItemDto.barcode,
              ),
            );
          }

          throw new HttpException(
            error.message,
            error.status || HttpStatus.INTERNAL_SERVER_ERROR,
          );
        }
      },
    );
  }

  async findAll(paginationDto: PaginationDto): Promise<PaginatedResult> {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    const query = this.productItemRepository
      .createQueryBuilder('productItem')
      .leftJoinAndSelect('productItem.product', 'product')
      .leftJoinAndSelect('productItem.variationOptions', 'variationOptions')
      .leftJoinAndSelect('variationOptions.variation', 'variation')
      .select([
        'productItem',
        'product.id',
        'product.name',
        'product.nameAr',
        'variationOptions.id',
        'variationOptions.value',
        'variation.id',
        'variation.name',
        'variation.nameAr',
      ])
      .skip(skip)
      .take(limit);

    const [productItems, total] = await query.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    const data = productItems.map((item) => {
      const { product, ...itemData } = item;
      return { ...itemData, ...product };
    });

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

  async searchByName(
    searchName: string,
    paginationDto: PaginationDto,
  ): Promise<PaginatedResult> {
    if (!searchName || searchName.trim() === '') {
      throw new BadRequestException(
        PRODUCT_ITEM_MESSAGES.ERROR.SEARCH_REQUIRED,
      );
    }

    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    const queryBuilder = this.productItemRepository
      .createQueryBuilder('productItem')
      .leftJoinAndSelect('productItem.variationOptions', 'variationOptions')
      .leftJoinAndSelect('variationOptions.variation', 'variation')
      .leftJoinAndSelect('productItem.product', 'product')
      .where('productItem.deletedAt IS NULL')
      .andWhere(
        '(LOWER(productItem.name) LIKE LOWER(:searchName) OR ' +
          'LOWER(productItem.nameAr) LIKE LOWER(:searchName) OR ' +
          'LOWER(product.name) LIKE LOWER(:searchName) OR ' +
          'LOWER(product.nameAr) LIKE LOWER(:searchName))',
        { searchName: `%${searchName.trim()}%` },
      )
      .skip(skip)
      .take(limit);

    const [productItems, total] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    const data = productItems.map((item) => {
      const { product, ...itemData } = item;
      return { ...itemData, name: product.name, nameAr: product.nameAr };
    });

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

  async findOne(id: number) {
    const productItem = await this.findProductItemByCondition(
      { id },
      PRODUCT_ITEM_MESSAGES.ERROR.ITEM_NOT_FOUND,
    );
    const { product, ...itemData } = productItem;
    return { ...itemData, ...product };
  }

  async update(id: number, updateProductItemDto: UpdateProductItemDto) {
    const productItem = await this.findProductItemByCondition(
      { id },
      PRODUCT_ITEM_MESSAGES.ERROR.ITEM_NOT_FOUND,
    );

    if (updateProductItemDto.productId) {
      const product = await this.productRepository.findOne({
        where: { id: updateProductItemDto.productId },
      });
      if (!product) {
        throw new NotFoundException(
          PRODUCT_ITEM_MESSAGES.ERROR.PRODUCT_NOT_FOUND,
        );
      }
      productItem.product = product;
    }

    if (updateProductItemDto.variationOptions) {
      const existingVariationOptions = productItem.variationOptions || [];

      const updatedVariationOptions = await Promise.all(
        updateProductItemDto.variationOptions.map(async (optionDto) => {
          let variation = await this.variationOptionRepository.manager
            .getRepository(Variation)
            .createQueryBuilder('variation')
            .where('variation.name = :name', { name: optionDto.variation.name })
            .getOne();

          if (!variation) {
            variation = this.variationOptionRepository.manager
              .getRepository(Variation)
              .create({ name: optionDto.variation.name });

            variation = await this.variationOptionRepository.manager
              .getRepository(Variation)
              .save(variation);
          }

          let variationOption = existingVariationOptions.find(
            (vo) =>
              vo.variation.id === variation.id && vo.value === optionDto.value,
          );

          if (!variationOption) {
            variationOption = this.variationOptionRepository.create({
              variation,
              value: optionDto.value,
            });

            variationOption =
              await this.variationOptionRepository.save(variationOption);
          }

          return variationOption;
        }),
      );

      productItem.variationOptions = updatedVariationOptions;
    }

    delete updateProductItemDto.variationOptions;
    Object.assign(productItem, updateProductItemDto);

    try {
      return await this.productItemRepository.save(productItem);
    } catch (err) {
      throw new HttpException(
        err.message,
        err.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async remove(id: number) {
    const productItem = await this.findProductItemByCondition(
      { id },
      PRODUCT_ITEM_MESSAGES.ERROR.ITEM_NOT_FOUND,
    );
    await this.productItemRepository.softDelete({ id });
    return productItem;
  }

  private async findProductItemByCondition(
    condition: object,
    errorMessage: string,
  ) {
    const productItem = await this.productItemRepository.findOne({
      where: condition,
      relations: ['variationOptions', 'variationOptions.variation', 'product'],
    });
    if (!productItem) {
      throw new NotFoundException(errorMessage);
    }
    return productItem;
  }

  async uploadImage(id: number, file: Express.Multer.File, field: 'main') {
    const productItem = await this.findProductItemByCondition(
      { id },
      PRODUCT_ITEM_MESSAGES.ERROR.ITEM_NOT_FOUND,
    );

    const imageUrl = await this.cloudinaryService.uploadImage(file.buffer);
    productItem.mainPhoto = imageUrl;
    return await this.productItemRepository.save(productItem);
  }

  async uploadImages(id: number, files: Express.Multer.File[]) {
    const productItem = await this.findProductItemByCondition(
      { id },
      PRODUCT_ITEM_MESSAGES.ERROR.ITEM_NOT_FOUND,
    );

    const imageUrls = await Promise.all(
      files.map((file) => this.cloudinaryService.uploadImage(file.buffer)),
    );

    productItem.photos = imageUrls;
    return await this.productItemRepository.save(productItem);
  }
}
