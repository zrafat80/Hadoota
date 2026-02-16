import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Status } from './entities/status.entity';

@Injectable()
export class StatusSeeder {
  constructor(
    @Inject('STATUS_REPOSITORY')
    private statusRepository: Repository<Status>,
  ) {}

  async seed() {
    console.log('Seeding statuses...');

    const statuses = [
      // ================= Purchase request statuses =================
      {
        name: 'purchase_request_pending',
        nameAr: 'طلب شراء قيد الانتظار',
        description:
          'A user has created a purchase request and it is awaiting review',
        descriptionAr: 'طلب الشراء في انتظار الموافقة',
      },
      {
        name: 'purchase_request_cancelled',
        nameAr: 'طلب شراء ملغي',
        description: 'Purchase request has been cancelled',
        descriptionAr: 'تم إلغاء طلب الشراء',
      },
      {
        name: 'purchase_request_approved',
        nameAr: 'طلب شراء موافق عليه',
        description: 'Purchase request has been approved',
        descriptionAr: 'تمت الموافقة على طلب الشراء',
      },
      {
        name: 'purchase_request_rejected',
        nameAr: 'طلب شراء مرفوض',
        description: 'Purchase request has been rejected',
        descriptionAr: 'تم رفض طلب الشراء',
      },
      {
        name: 'purchase_request_completed',
        nameAr: 'طلب شراء مكتمل',
        description:
          'Purchase request has been received and added to inventory',
        descriptionAr: 'تم اكمال طلب الشراء',
      },

      // ================= Order statuses =================
      {
        name: 'order_pending',
        nameAr: 'طلب بيع قيد الانتظار',
        description: 'Order is pending and awaiting processing',
        descriptionAr: 'الطلب قيد الانتظار وفي انتظار المعالجة',
      },
      {
        name: 'order_shipped',
        nameAr: 'طلب تم شحنه',
        description: 'Order has been shipped and is on the way',
        descriptionAr: 'تم شحن الطلب وهو في الطريق',
      },
      {
        name: 'order_cancelled',
        nameAr: 'طلب ملغي',
        description: 'Order has been cancelled',
        descriptionAr: 'تم إلغاء الطلب',
      },
      {
        name: 'order_completed',
        nameAr: 'طلب مكتمل',
        description: 'Order has been delivered and completed',
        descriptionAr: 'تم تسليم الطلب واكتماله',
      },

      // ================= Return statuses =================
      {
        name: 'return_requested',
        nameAr: 'طلب إرجاع قيد المراجعة',
        description: 'Return has been requested and is awaiting approval',
        descriptionAr: 'طلب الإرجاع قيد المراجعة',
      },
      {
        name: 'return_approved',
        nameAr: 'طلب إرجاع موافق عليه',
        description: 'Return has been approved',
        descriptionAr: 'تمت الموافقة على طلب الإرجاع',
      },
      {
        name: 'return_rejected',
        nameAr: 'طلب إرجاع مرفوض',
        description: 'Return has been rejected',
        descriptionAr: 'تم رفض طلب الإرجاع',
      },
      {
        name: 'return_completed',
        nameAr: 'طلب إرجاع مكتمل',
        description:
          'Returned items received and inventory updated successfully',
        descriptionAr: 'تم استلام المنتجات المرتجعة وتحديث المخزون',
      },
    ];

    for (const statusData of statuses) {
      const existingStatus = await this.statusRepository.findOne({
        where: { name: statusData.name },
      });

      if (!existingStatus) {
        const status = this.statusRepository.create(statusData);
        await this.statusRepository.save(status);
      }
    }

    console.log('Status seeded successfully');
  }
}
