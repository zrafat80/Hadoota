import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { Repository } from 'typeorm';
import { hash } from 'bcryptjs';
import { Role } from '../roles/entities/role.entity';
import { Branch } from '../branches/entities/branch.entity';
import { config } from 'dotenv';
import * as process from 'node:process';
import { PaginatedResult, PaginationDto } from '../common/dtos/pagination.dto';
import { BaseService } from '../common/services/base.service';
import { USERS_CONSTANTS, USERS_MESSAGES } from './users.constants';

config();

@Injectable()
export class UsersService extends BaseService<User> {
  constructor(
    @Inject('USER_REPOSITORY') private userRepository: Repository<User>,
    @Inject('ROLE_REPOSITORY') private roleRepository: Repository<Role>,
    @Inject('BRANCH_REPOSITORY') private branchRepository: Repository<Branch>,
  ) {
    super(userRepository);
  }

  // ---------------------
  // Public registration
  // ---------------------
  async registerPublic(createUserDto: CreateUserDto) {
    // Check if user exists
    const existingUser =
      (await this.userRepository.findOneBy({ email: createUserDto.email })) ||
      (await this.userRepository.findOneBy({
        username: createUserDto.username,
      }));

    if (existingUser) {
      throw new ConflictException(USERS_MESSAGES.ERROR.USER_EXISTS);
    }

    // Assign default role 'customer'
    const customerRole = await this.roleRepository.findOneBy({
      name: USERS_CONSTANTS.DEFAULT_ROLE,
    });
    if (!customerRole) {
      throw new NotFoundException(USERS_MESSAGES.ERROR.CUSTOMER_ROLE_MISSING);
    }

    // Assign default branch (main branch)
    const branch = await this.branchRepository.findOneBy({
      id: USERS_CONSTANTS.MAIN_BRANCH_ID,
    });
    if (!branch) {
      throw new NotFoundException(USERS_MESSAGES.ERROR.BRANCH_NOT_FOUND);
    }

    // Hash password
    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || USERS_CONSTANTS.BCRYPT.DEFAULT_ROUNDS;
    createUserDto.password = await hash(createUserDto.password, saltRounds);

    // Create user entity
    const newUser = this.userRepository.create({
      ...createUserDto,
      roles: [customerRole],
      branch,
    });

    await this.userRepository.save(newUser);
    delete newUser.password;
    newUser.roleIds = [customerRole.id];

    return newUser;
  }

  // ---------------------
  // Original methods
  // ---------------------
  async findAll(
    paginationDto: PaginationDto,
    branchId: number,
  ): Promise<PaginatedResult> {
    const { 
      page = USERS_CONSTANTS.PAGINATION.DEFAULT_PAGE, 
      limit = USERS_CONSTANTS.PAGINATION.DEFAULT_LIMIT 
    } = paginationDto;
    
    const skip = (page - 1) * limit;

    const [users, total] = await this.userRepository.findAndCount({
      where: { branchId },
      relations: ['roles'],
      skip,
      take: limit,
    });

    users.forEach((user) => delete user.password);
    users.forEach((user) => {
      user.roleIds = user.roles.map((role) => role.id);
      delete user.roles;
    });

    const totalPages = Math.ceil(total / limit);

    return {
      data: users,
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
    const user = await this.userRepository.findOne({
      where: { id, branchId: userBranchId },
      relations: ['roles'],
    });
    
    if (!user) {
      throw new NotFoundException(
        userBranchId 
          ? USERS_MESSAGES.ERROR.USER_NOT_FOUND_IN_BRANCH 
          : USERS_MESSAGES.ERROR.USER_NOT_FOUND,
      );
    }

    delete user.password;
    user.roleIds = user.roles.map((role) => role.id);
    delete user.roles;

    return user;
  }

  async findOneByCondition(condition: object, relations?: string[]) {
    return await this.userRepository.findOne({
      where: condition,
      relations: relations,
    });
  }

  async create(createUserDto: CreateUserDto, userBranchId?: number) {
    // Check if user exists
    const existingUser =
      (await this.userRepository.findOneBy({ email: createUserDto.email })) ||
      (await this.userRepository.findOneBy({
        username: createUserDto.username,
      }));
      
    if (existingUser) {
      throw new ConflictException(USERS_MESSAGES.ERROR.USER_EXISTS);
    }

    // Assign roles (Logic commented out in original, kept as is)
    const roles = [];
    
    // Assign branch
    const branch = await this.branchRepository.findOneBy({
      id: USERS_CONSTANTS.MAIN_BRANCH_ID,
    });
    if (!branch) {
      throw new NotFoundException(USERS_MESSAGES.ERROR.BRANCH_NOT_FOUND);
    }

    // Hash password
    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || USERS_CONSTANTS.BCRYPT.DEFAULT_ROUNDS;
    createUserDto.password = await hash(createUserDto.password, saltRounds);

    const newUser = this.userRepository.create({
      ...createUserDto,
      roles,
      branch,
    });
    await this.userRepository.save(newUser);
    delete newUser.password;
    return newUser;
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    const user = await this.findOneByCondition({ id });
    if (!user) {
      throw new NotFoundException(USERS_MESSAGES.ERROR.USER_NOT_FOUND);
    }

    if (updateUserDto.password) {
      const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || USERS_CONSTANTS.BCRYPT.DEFAULT_ROUNDS;
      updateUserDto.password = await hash(updateUserDto.password, saltRounds);
    }

    Object.assign(user, updateUserDto);
    await this.userRepository.save(user);
    delete user.password;
    return user;
  }

  async remove(id: number, userBranchId: number) {
    const user = await this.findOneByCondition({ id, branchId: userBranchId });

    if (!user) {
      throw new NotFoundException(USERS_MESSAGES.ERROR.USER_NOT_FOUND_IN_BRANCH);
    }

    await this.userRepository.softRemove(user);
    delete user.password;
    return user;
  }

  async getBalance(userId: number): Promise<{ balance: number }> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'balance'],
    });

    if (!user) {
      throw new NotFoundException(USERS_MESSAGES.ERROR.USER_NOT_FOUND);
    }

    return { balance: user.balance };
  }
}