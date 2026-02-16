import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Role } from './entities/role.entity';
import { Permission } from '../permissions/entities/permission.entity';

@Injectable()
export class RolesSeeder {
  constructor(
    @Inject('ROLE_REPOSITORY')
    private roleRepository: Repository<Role>,
    @Inject('PERMISSION_REPOSITORY')
    private permissionRepository: Repository<Permission>,
  ) {}

  async seed() {
    /** -------------------------
     *  ADMIN ROLE - full access
     * ------------------------- */
    const adminRoleExists = await this.roleRepository.findOne({
      where: { name: 'Admin' },
    });

    if (!adminRoleExists) {
      const allPermissions = await this.permissionRepository.find();

      const adminRole = this.roleRepository.create({
        name: 'Admin',
        nameAr: 'مدير النظام',
        description: 'Administrator with full system access',
        descriptionAr: 'مدير النظام مع صلاحيات كاملة',
        isActive: true,
        permissions: allPermissions,
      });

      await this.roleRepository.save(adminRole);
      console.log('Admin role created with all permissions');
    }

    /** -------------------------
     *  NORMAL USER ROLE - read-only
     * ------------------------- */
    const normalUserRoleExists = await this.roleRepository.findOne({
      where: { name: 'NormalUser' },
    });

    if (!normalUserRoleExists) {
      // Get all read permissions (like find/get)
      const readPermissions = await this.permissionRepository
        .createQueryBuilder('permission')
        .where(
          'permission.name LIKE :find OR permission.name LIKE :get OR permission.name = :myReturns',
          {
            find: '%find%',
            get: '%get%',
            myReturns: 'OrdersController:findMyReturns', // explicitly add this
          },
        )
        .getMany();

      // Also explicitly include StatusController:findAll to fix 403
      const statusPermission = await this.permissionRepository.findOne({
        where: { name: 'StatusController:findAll' },
      });
      if (statusPermission) {
        readPermissions.push(statusPermission);
      }

      const normalUserRole = this.roleRepository.create({
        name: 'NormalUser',
        nameAr: 'مستخدم عادي',
        description: 'Basic user with read access',
        descriptionAr: 'مستخدم أساسي مع صلاحيات قراءة',
        isActive: true,
        permissions: readPermissions,
      });

      await this.roleRepository.save(normalUserRole);
      console.log('NormalUser role created with read permissions');
    }

    /** -------------------------
     *  REPORTER ROLE - reports access
     * ------------------------- */
    const reporterRoleExists = await this.roleRepository.findOne({
      where: { name: 'Reporter' },
    });

    if (!reporterRoleExists) {
      const reportPermissions = await this.permissionRepository
        .createQueryBuilder('permission')
        .where('permission.name LIKE :pattern', {
          pattern: 'ReportsController%',
        })
        .getMany();

      const reporterRole = this.roleRepository.create({
        name: 'Reporter',
        nameAr: 'مراسل',
        description: 'User with read and report access',
        descriptionAr: 'مستخدم مع صلاحيات قراءة وإنشاء تقارير',
        isActive: true,
        permissions: reportPermissions,
      });

      await this.roleRepository.save(reporterRole);
      console.log('Reporter role created with ReportsController permissions');
    }

    console.log('Roles seeded successfully');
  }
}
