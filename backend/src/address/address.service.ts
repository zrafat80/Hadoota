// address.service.ts

import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Address } from '../common/entities/address.entity';
import { CreateAddressDto } from '../common/dtos/create-address.dto';
import { UpdateAddressDto } from '../common/dtos/update-address.dto';

@Injectable()
export class AddressService {
  constructor(
    @Inject('ADDRESS_REPOSITORY') private addressRepository: Repository<Address>,
  ) {}

  // Create a new address
async create(userId: number, createAddressDto: CreateAddressDto) {
  const address = this.addressRepository.create({
    ...createAddressDto,
    user: { id: userId }, // ✅ THIS IS THE FIX
  });

  return this.addressRepository.save(address);
}

  // Get all addresses for a user
  async findAll(userId: number) {

    return this.addressRepository.find({
      where: {
        user: {
          id: userId,  // Correctly reference the user relationship
        },
      },
    });
  }

  // Get a specific address by ID
  async findOne(id: number) {
    const address = await this.addressRepository.findOne({ where: { id } });
    if (!address) {
      throw new NotFoundException('Address not found');
    }
    return address;
  }

  // Update an address
  async update(id: number, updateAddressDto: UpdateAddressDto) {
    const address = await this.addressRepository.findOne({ where: { id } });
    if (!address) {
      throw new NotFoundException('Address not found');
    }

    Object.assign(address, updateAddressDto);
    return this.addressRepository.save(address);
  }

  // Delete an address
  async remove(id: number) {
    const address = await this.addressRepository.findOne({ where: { id } });
    if (!address) {
      throw new NotFoundException('Address not found');
    }
    return this.addressRepository.remove(address);
  }
}
