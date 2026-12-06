import type { LedgerState, Product, Transaction } from '../types/ledger';

function daysAgoIso(daysAgo: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function createSeedData(): LedgerState {
  const products: Product[] = [
    {
      id: 'prod_kopi_aren',
      name: 'Es Kopi Susu Aren',
      category: 'Minuman',
      unit: 'cup',
      buyPrice: 8500,
      sellPrice: 18000,
      stock: 34,
      minStock: 10,
      updatedAt: daysAgoIso(0, 8, 15),
    },
    {
      id: 'prod_matcha',
      name: 'Matcha Latte Dingin',
      category: 'Minuman',
      unit: 'cup',
      buyPrice: 10500,
      sellPrice: 22000,
      stock: 19,
      minStock: 8,
      updatedAt: daysAgoIso(0, 8, 15),
    },
    {
      id: 'prod_croissant',
      name: 'Butter Croissant',
      category: 'Roti & Kue',
      unit: 'pcs',
      buyPrice: 9000,
      sellPrice: 19000,
      stock: 6,
      minStock: 8,
      updatedAt: daysAgoIso(0, 9, 0),
    },
    {
      id: 'prod_roti_bakar',
      name: 'Roti Bakar Cokelat Keju',
      category: 'Roti & Kue',
      unit: 'porsi',
      buyPrice: 9500,
      sellPrice: 20000,
      stock: 15,
      minStock: 6,
      updatedAt: daysAgoIso(1, 10, 0),
    },
    {
      id: 'prod_risol',
      name: 'Risol Mayo Box (4 pcs)',
      category: 'Camilan',
      unit: 'box',
      buyPrice: 11000,
      sellPrice: 24000,
      stock: 12,
      minStock: 5,
      updatedAt: daysAgoIso(1, 10, 0),
    },
    {
      id: 'prod_teh_tarik',
      name: 'Teh Tarik Botol 250ml',
      category: 'Minuman',
      unit: 'botol',
      buyPrice: 6000,
      sellPrice: 14000,
      stock: 0,
      minStock: 10,
      updatedAt: daysAgoIso(1, 16, 30),
    },
  ];

  const transactions: Transaction[] = [
    // Hari Ini
    {
      id: 'tx_01',
      type: 'sale',
      date: daysAgoIso(0, 14, 25),
      items: [
        {
          productId: 'prod_kopi_aren',
          productName: 'Es Kopi Susu Aren',
          unit: 'cup',
          quantity: 4,
          unitPrice: 18000,
          costPerUnit: 8500,
        },
        {
          productId: 'prod_croissant',
          productName: 'Butter Croissant',
          unit: 'pcs',
          quantity: 2,
          unitPrice: 19000,
          costPerUnit: 9000,
        },
      ],
      totalAmount: 110000,
      paymentMethod: 'QRIS',
      note: 'Order meja 3 & takeaway',
      createdAt: daysAgoIso(0, 14, 25),
    },
    {
      id: 'tx_02',
      type: 'sale',
      date: daysAgoIso(0, 11, 40),
      items: [
        {
          productId: 'prod_matcha',
          productName: 'Matcha Latte Dingin',
          unit: 'cup',
          quantity: 3,
          unitPrice: 22000,
          costPerUnit: 10500,
        },
        {
          productId: 'prod_risol',
          productName: 'Risol Mayo Box (4 pcs)',
          unit: 'box',
          quantity: 2,
          unitPrice: 24000,
          costPerUnit: 11000,
        },
      ],
      totalAmount: 114000,
      paymentMethod: 'Tunai',
      note: 'Pelanggan kantor sebelah',
      createdAt: daysAgoIso(0, 11, 40),
    },
    {
      id: 'tx_03',
      type: 'expense',
      date: daysAgoIso(0, 9, 45),
      expenseCategory: 'Kemasan',
      totalAmount: 42000,
      paymentMethod: 'Tunai',
      note: 'Cup plastik 16oz, sedotan & kantong kraft',
      createdAt: daysAgoIso(0, 9, 45),
    },
    {
      id: 'tx_04',
      type: 'stock_in',
      date: daysAgoIso(0, 8, 15),
      productId: 'prod_kopi_aren',
      productName: 'Es Kopi Susu Aren',
      unit: 'cup',
      quantity: 20,
      unitPrice: 8500,
      totalAmount: 170000,
      affectsCashflow: true,
      paymentMethod: 'Transfer',
      note: 'Restok bahan biji kopi, susu UHT & gula aren',
      createdAt: daysAgoIso(0, 8, 15),
    },
    {
      id: 'tx_05',
      type: 'sale',
      date: daysAgoIso(0, 9, 10),
      items: [
        {
          productId: 'prod_kopi_aren',
          productName: 'Es Kopi Susu Aren',
          unit: 'cup',
          quantity: 5,
          unitPrice: 18000,
          costPerUnit: 8500,
        },
        {
          productId: 'prod_roti_bakar',
          productName: 'Roti Bakar Cokelat Keju',
          unit: 'porsi',
          quantity: 2,
          unitPrice: 20000,
          costPerUnit: 9500,
        },
      ],
      totalAmount: 130000,
      paymentMethod: 'QRIS',
      note: 'Pesanan pagi',
      createdAt: daysAgoIso(0, 9, 10),
    },

    // Kemarin (1 hari lalu)
    {
      id: 'tx_06',
      type: 'sale',
      date: daysAgoIso(1, 17, 15),
      items: [
        {
          productId: 'prod_kopi_aren',
          productName: 'Es Kopi Susu Aren',
          unit: 'cup',
          quantity: 8,
          unitPrice: 18000,
          costPerUnit: 8500,
        },
        {
          productId: 'prod_croissant',
          productName: 'Butter Croissant',
          unit: 'pcs',
          quantity: 5,
          unitPrice: 19000,
          costPerUnit: 9000,
        },
      ],
      totalAmount: 239000,
      paymentMethod: 'QRIS',
      note: 'Closing sore',
      createdAt: daysAgoIso(1, 17, 15),
    },
    {
      id: 'tx_07',
      type: 'expense',
      date: daysAgoIso(1, 13, 20),
      expenseCategory: 'Listrik & Air',
      totalAmount: 55000,
      paymentMethod: 'QRIS',
      note: 'Token listrik & es batu kristal',
      createdAt: daysAgoIso(1, 13, 20),
    },
    {
      id: 'tx_08',
      type: 'sale',
      date: daysAgoIso(1, 12, 10),
      items: [
        {
          productId: 'prod_teh_tarik',
          productName: 'Teh Tarik Botol 250ml',
          unit: 'botol',
          quantity: 6,
          unitPrice: 14000,
          costPerUnit: 6000,
        },
        {
          productId: 'prod_risol',
          productName: 'Risol Mayo Box (4 pcs)',
          unit: 'box',
          quantity: 3,
          unitPrice: 24000,
          costPerUnit: 11000,
        },
      ],
      totalAmount: 156000,
      paymentMethod: 'Transfer',
      note: 'Pesanan arisan',
      createdAt: daysAgoIso(1, 12, 10),
    },

    // 2 hari lalu
    {
      id: 'tx_09',
      type: 'sale',
      date: daysAgoIso(2, 16, 40),
      items: [
        {
          productId: 'prod_kopi_aren',
          productName: 'Es Kopi Susu Aren',
          unit: 'cup',
          quantity: 10,
          unitPrice: 18000,
          costPerUnit: 8500,
        },
        {
          productId: 'prod_matcha',
          productName: 'Matcha Latte Dingin',
          unit: 'cup',
          quantity: 4,
          unitPrice: 22000,
          costPerUnit: 10500,
        },
      ],
      totalAmount: 268000,
      paymentMethod: 'QRIS',
      createdAt: daysAgoIso(2, 16, 40),
    },
    {
      id: 'tx_10',
      type: 'stock_in',
      date: daysAgoIso(2, 9, 0),
      productId: 'prod_croissant',
      productName: 'Butter Croissant',
      unit: 'pcs',
      quantity: 15,
      unitPrice: 9000,
      totalAmount: 135000,
      affectsCashflow: true,
      paymentMethod: 'Tunai',
      note: 'Kiriman bakery pagi',
      createdAt: daysAgoIso(2, 9, 0),
    },
    {
      id: 'tx_11',
      type: 'expense',
      date: daysAgoIso(2, 11, 0),
      expenseCategory: 'Ongkir & Transport',
      totalAmount: 25000,
      paymentMethod: 'Tunai',
      note: 'Bensin & kurir pengantar bahan',
      createdAt: daysAgoIso(2, 11, 0),
    },

    // 3 hari lalu
    {
      id: 'tx_12',
      type: 'sale',
      date: daysAgoIso(3, 15, 30),
      items: [
        {
          productId: 'prod_roti_bakar',
          productName: 'Roti Bakar Cokelat Keju',
          unit: 'porsi',
          quantity: 7,
          unitPrice: 20000,
          costPerUnit: 9500,
        },
        {
          productId: 'prod_kopi_aren',
          productName: 'Es Kopi Susu Aren',
          unit: 'cup',
          quantity: 7,
          unitPrice: 18000,
          costPerUnit: 8500,
        },
      ],
      totalAmount: 266000,
      paymentMethod: 'Tunai',
      createdAt: daysAgoIso(3, 15, 30),
    },
    {
      id: 'tx_13',
      type: 'expense',
      date: daysAgoIso(3, 18, 0),
      expenseCategory: 'Promosi',
      totalAmount: 35000,
      paymentMethod: 'QRIS',
      note: 'Iklan promo akhir pekan',
      createdAt: daysAgoIso(3, 18, 0),
    },

    // 4 hari lalu
    {
      id: 'tx_14',
      type: 'sale',
      date: daysAgoIso(4, 14, 15),
      items: [
        {
          productId: 'prod_matcha',
          productName: 'Matcha Latte Dingin',
          unit: 'cup',
          quantity: 6,
          unitPrice: 22000,
          costPerUnit: 10500,
        },
        {
          productId: 'prod_risol',
          productName: 'Risol Mayo Box (4 pcs)',
          unit: 'box',
          quantity: 4,
          unitPrice: 24000,
          costPerUnit: 11000,
        },
      ],
      totalAmount: 228000,
      paymentMethod: 'QRIS',
      createdAt: daysAgoIso(4, 14, 15),
    },
    {
      id: 'tx_15',
      type: 'stock_in',
      date: daysAgoIso(4, 8, 30),
      productId: 'prod_matcha',
      productName: 'Matcha Latte Dingin',
      unit: 'cup',
      quantity: 20,
      unitPrice: 10500,
      totalAmount: 210000,
      affectsCashflow: true,
      paymentMethod: 'Transfer',
      note: 'Bubuk matcha premium 1kg + susu',
      createdAt: daysAgoIso(4, 8, 30),
    },

    // 5 hari lalu
    {
      id: 'tx_16',
      type: 'sale',
      date: daysAgoIso(5, 16, 0),
      items: [
        {
          productId: 'prod_kopi_aren',
          productName: 'Es Kopi Susu Aren',
          unit: 'cup',
          quantity: 12,
          unitPrice: 18000,
          costPerUnit: 8500,
        },
        {
          productId: 'prod_croissant',
          productName: 'Butter Croissant',
          unit: 'pcs',
          quantity: 6,
          unitPrice: 19000,
          costPerUnit: 9000,
        },
      ],
      totalAmount: 330000,
      paymentMethod: 'Tunai',
      createdAt: daysAgoIso(5, 16, 0),
    },
    {
      id: 'tx_17',
      type: 'expense',
      date: daysAgoIso(5, 10, 0),
      expenseCategory: 'Sewa Tempat',
      totalAmount: 150000,
      paymentMethod: 'Transfer',
      note: 'Iuran lapak mingguan',
      createdAt: daysAgoIso(5, 10, 0),
    },

    // 6 hari lalu
    {
      id: 'tx_18',
      type: 'sale',
      date: daysAgoIso(6, 15, 45),
      items: [
        {
          productId: 'prod_kopi_aren',
          productName: 'Es Kopi Susu Aren',
          unit: 'cup',
          quantity: 9,
          unitPrice: 18000,
          costPerUnit: 8500,
        },
        {
          productId: 'prod_teh_tarik',
          productName: 'Teh Tarik Botol 250ml',
          unit: 'botol',
          quantity: 8,
          unitPrice: 14000,
          costPerUnit: 6000,
        },
      ],
      totalAmount: 274000,
      paymentMethod: 'QRIS',
      createdAt: daysAgoIso(6, 15, 45),
    },
  ];

  transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return {
    products,
    transactions,
    settings: {
      shopName: 'Kopi & Roti Senja',
      ownerName: 'Pemilik Toko',
      isDemoData: true,
    },
  };
}

export function createEmptyState(shopName = 'Usaha Harian Saya'): LedgerState {
  return {
    products: [],
    transactions: [],
    settings: {
      shopName,
      ownerName: 'Pemilik Toko',
      isDemoData: false,
    },
  };
}
