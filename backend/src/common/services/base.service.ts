import { FindManyOptions, FindOneOptions, Repository } from 'typeorm';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginatedResult, PaginationDto } from '../dtos/pagination.dto';

@Injectable()
export class BaseService<T> {
  protected constructor(protected repository: Repository<T>) {}

  protected addBranchFilter(
    options: FindManyOptions<T> | FindOneOptions<T>,
    branchId?: number,
  ): void {
    if (branchId) {
      const where = options.where ?? {};
      options.where = {
        ...(where as any),
        branchId,
      };
    }
  }

  async findAll(
    paginationDto: PaginationDto,
    branchId?: number,
    relations: string[] = [], // ✅ default to empty array
  ): Promise<PaginatedResult> {
    const { page = 1, limit = 10 } = paginationDto;
    const skip = (page - 1) * limit;

    const options: FindManyOptions<T> = {
      skip,
      take: limit,
      relations,
    };

    if (branchId !== 1) this.addBranchFilter(options, branchId);

    const [data, total] = await this.repository.findAndCount(options);
    const totalPages = Math.ceil(total / limit);

    // Build relation mapping info
    const relationMappings = relations.map((relation) => ({
      relation,
      nameField: relation + 'Name',
    }));

    // 🔥 Use Object.assign to keep all entity columns like nameAr
    const newData = data.map((entity) => {
      const result = Object.assign({}, entity);

      relationMappings.forEach(({ relation, nameField }) => {
        if (entity[relation]) {
          result[nameField] = entity[relation].name || null;
          delete result[relation]; // keep only name field
        } else {
          result[nameField] = null;
        }
      });

      return result;
    });

    return {
      data: newData,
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

  async findOne(
    id: number,
    branchId: number,
    relations: string[] = [], // ✅ default to empty array
  ): Promise<T> {
    const options: FindOneOptions<T> = {
      where: { id } as any,
      relations,
    };

    if (branchId !== 1) this.addBranchFilter(options, branchId);

    const entity = await this.repository.findOne(options);
    if (!entity) {
      throw new NotFoundException(
        `${this.repository.metadata.name} with id ${id} not found`,
      );
    }

    return entity;
  }
}
