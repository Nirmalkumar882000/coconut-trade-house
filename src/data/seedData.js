import { STORAGE_KEYS } from '../services/storageService';

const d = (daysAgo) => {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return dt.toISOString().split('T')[0];
};

const dtISO = (daysAgo) => {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return dt.toISOString();
};

export function createSeedData() {
  const traderProfile = {
    id: 'TRD-0001',
    businessName: 'Kongu Velaan Coconut Traders',
    contactPerson: 'Senthil Kumaravel',
    proprietorPartners: 'Senthil Kumaravel & Muruganandam R.',
    mobile: '9842211220',
    email: 'accounts@konguvelaan.in',
    upiId: 'konguvelaan@okaxis',
    address: '42, Pollachi-Udumalpet Main Road, Market Yard, Pollachi, Coimbatore - 642001',
    digiPin: '4P9-K2M-8812',
    gstRegistered: true,
    gstNumber: '33AABFK4521M1Z5',
    panNumber: 'AABFK4521M',
    logoText: 'KV',
    storefrontActive: true,
    activeRole: 'Owner',
  };

  const settings = {
    coconutGrades: [
      { id: 'GR-A', name: 'Grade A', description: 'Large mature nuts (>550g)', defaultPurchaseRatePerKg: 34, defaultSellingRatePerKg: 42 },
      { id: 'GR-B', name: 'Grade B', description: 'Medium mature nuts (400-550g)', defaultPurchaseRatePerKg: 30, defaultSellingRatePerKg: 37 },
      { id: 'GR-C', name: 'Grade C', description: 'Small / sorting nuts (<400g)', defaultPurchaseRatePerKg: 24, defaultSellingRatePerKg: 30 },
      { id: 'GR-OT', name: 'Other Grade', description: 'Cracked / odd size nuts', defaultPurchaseRatePerKg: 18, defaultSellingRatePerKg: 23 },
    ],
    kopparaiDefaultRatePerKg: 98,
    tenderDefaultRatePerNut: 26,
    huskDefaultRatePerUnit: 2.5,
    chargeConfig: {
      transport: { label: 'Transport Charge', defaultAmount: 1200, deductFromFarmOwner: false, isDemo: true },
      pluckingLabour: { label: 'Plucking Labour (CCP)', defaultPerTree: 45, deductFromFarmOwner: true, isDemo: true },
      huskRemovalLabour: { label: 'Husk Removal Labour (CCH)', defaultPer1000Nuts: 850, deductFromFarmOwner: true, isDemo: true },
      makamai: { label: 'Makamai (Market Cess %)', defaultPercent: 1.5, deductFromFarmOwner: true, isDemo: true },
      otherCharges: { label: 'Other / Loading Charges', defaultAmount: 300, deductFromFarmOwner: false, isDemo: true },
    },
    reservationExpiryHours: 24,
    defaultCreditLimit: 150000,
    defaultCreditDays: 15,
    defaultGstPercent: 0, // Raw agricultural coconut is typically 0% GST; configurable per product
    deliverySlabs: [
      { id: 'SLAB-1', name: 'Local Zone (0-25 km, up to 500 kg) [Demo]', minWeightKg: 0, maxWeightKg: 500, minDistanceKm: 0, maxDistanceKm: 25, baseCharge: 450, perExtraKg: 0 },
      { id: 'SLAB-2', name: 'District Zone (0-60 km, 501-2000 kg) [Demo]', minWeightKg: 501, maxWeightKg: 2000, minDistanceKm: 0, maxDistanceKm: 60, baseCharge: 950, perExtraKg: 0.4 },
      { id: 'SLAB-3', name: 'Regional Zone (26-120 km, up to 1000 kg) [Demo]', minWeightKg: 0, maxWeightKg: 1000, minDistanceKm: 26, maxDistanceKm: 120, baseCharge: 1350, perExtraKg: 0.6 },
      { id: 'SLAB-4', name: 'Bulk Regional (61-250 km, 1001-5000 kg) [Demo]', minWeightKg: 1001, maxWeightKg: 5000, minDistanceKm: 61, maxDistanceKm: 250, baseCharge: 2400, perExtraKg: 0.5 },
    ],
    userRoles: [
      { id: 'ROLE-1', name: 'Owner', permissions: ['all', 'approve_payments', 'approve_salary', 'edit_settings', 'override_price'] },
      { id: 'ROLE-2', name: 'Field Supervisor', permissions: ['harvest', 'pluckers', 'husk_removal', 'collection', 'attendance'] },
      { id: 'ROLE-3', name: 'Accounts', permissions: ['bills', 'invoices', 'payments', 'ledgers', 'expenses', 'reports'] },
      { id: 'ROLE-4', name: 'Driver', permissions: ['collection', 'deliveries'] },
    ],
  };

  const farmOwners = [
    { id: 'FRM-0001', name: 'Kandasamy Gounder', mobile: '9842201001', altMobile: '9842201099', address: '12, Kovilpalayam Road', village: 'Sethumadai', district: 'Coimbatore', state: 'Tamil Nadu', digiPin: '4P8-A11-2201', landmark: 'Near Mariamman Kovil', bankName: 'Canara Bank', accountNumber: '110045218801', ifsc: 'CNRB0001245', upiId: 'kandasamy@okaxis', appRegistered: true, notes: 'Regular ripe & kopparai supplier' },
    { id: 'FRM-0002', name: 'Natarajan Chettiar', mobile: '9842201002', altMobile: '', address: '45, Main Bazaar', village: 'Negamam', district: 'Coimbatore', state: 'Tamil Nadu', digiPin: '4P8-B22-3302', landmark: 'Opp. Water Tank', bankName: 'SBI', accountNumber: '30214569871', ifsc: 'SBIN0000912', upiId: 'natarajan@oksbi', appRegistered: true, notes: 'High yield hybrid trees' },
    { id: 'FRM-0003', name: 'Palanisamy M.', mobile: '9842201003', altMobile: '9443101003', address: '8, Thottam Street', village: 'Anaimalai', district: 'Coimbatore', state: 'Tamil Nadu', digiPin: '4P8-C33-4403', landmark: 'Near Masaniamman Temple', bankName: 'Indian Bank', accountNumber: '6124589012', ifsc: 'IDIB000A045', upiId: 'palanisamy@okicici', appRegistered: false, notes: 'Phone-only farmer; prefers cash/UPI' },
    { id: 'FRM-0004', name: 'Subramanian V.', mobile: '9842201004', altMobile: '', address: '23, Udumalai Road', village: 'Udumalpet', district: 'Tiruppur', state: 'Tamil Nadu', digiPin: '4P9-D44-5504', landmark: 'Near Bus Stand', bankName: 'IOB', accountNumber: '04510100004512', ifsc: 'IOBA0000451', upiId: 'subbu@ybl', appRegistered: true, notes: 'Tender coconut specialist' },
    { id: 'FRM-0005', name: 'Ramasamy Naicker', mobile: '9842201005', altMobile: '', address: '77, Palladam Salai', village: 'Kinathukadavu', district: 'Coimbatore', state: 'Tamil Nadu', digiPin: '4P8-E55-6605', landmark: 'Near Toll Gate', bankName: 'HDFC Bank', accountNumber: '50100234567890', ifsc: 'HDFC0001122', upiId: 'ramasamy@hdfcbank', appRegistered: true, notes: '20 acres irrigated' },
    { id: 'FRM-0006', name: 'Velusamy K.', mobile: '9842201006', altMobile: '', address: '19, West Street', village: 'Kangayam', district: 'Tiruppur', state: 'Tamil Nadu', digiPin: '4P9-F66-7706', landmark: 'Near Oil Mill', bankName: 'KVB', accountNumber: '12041550000891', ifsc: 'KVBL0001204', upiId: 'velusamy@kvb', appRegistered: false, notes: 'Phone-only; kopparai available' },
    { id: 'FRM-0007', name: 'Thirumalaiappan S.', mobile: '9842201007', altMobile: '', address: '5, Canal Bank', village: 'Aliyar', district: 'Coimbatore', state: 'Tamil Nadu', digiPin: '4P8-G77-8807', landmark: 'Near Aliyar Dam Park', bankName: 'SBI', accountNumber: '31458962001', ifsc: 'SBIN0002211', upiId: 'thirumalai@oksbi', appRegistered: true, notes: 'Tender & Ripe mixed' },
    { id: 'FRM-0008', name: 'Marimuthu P.', mobile: '9842201008', altMobile: '', address: '34, Agraharam', village: 'Gobichettipalayam', district: 'Erode', state: 'Tamil Nadu', digiPin: '4Q1-H88-9908', landmark: 'Near Kodiveri Road', bankName: 'Canara Bank', accountNumber: '110089562301', ifsc: 'CNRB0001890', upiId: 'marimuthu@okaxis', appRegistered: true, notes: 'Good quality Grade A' },
    { id: 'FRM-0009', name: 'Arumugam R.', mobile: '9842201009', altMobile: '', address: '91, Perundurai Road', village: 'Perundurai', district: 'Erode', state: 'Tamil Nadu', digiPin: '4Q1-J99-1109', landmark: 'Near SIPCOT Gate', bankName: 'TMB', accountNumber: '145100050304112', ifsc: 'TMBL0000145', upiId: 'arumugam@okicici', appRegistered: false, notes: 'Phone-only' },
    { id: 'FRM-0010', name: 'Selvaraj D.', mobile: '9842201010', altMobile: '', address: '14, Dharapuram Road', village: 'Dharapuram', district: 'Tiruppur', state: 'Tamil Nadu', digiPin: '4P9-K10-2210', landmark: 'Near Amaravathi Bridge', bankName: 'Indian Bank', accountNumber: '6254789102', ifsc: 'IDIB000D012', upiId: 'selvaraj@ybl', appRegistered: true, notes: 'Large tender coconut farm' },
  ];

  const farms = [
    { id: 'FM-0001', farmName: 'Sethumadai East Thottam', ownerId: 'FRM-0001', location: 'Sethumadai', digiPin: '4P8-A11-2201', acres: 14, trees: 980, coconutType: 'Ripe Coconut', expectedYield: 12500, address: 'SF 102/1, Sethumadai', notes: 'Drip irrigated' },
    { id: 'FM-0002', farmName: 'Sethumadai River Plot', ownerId: 'FRM-0001', location: 'Sethumadai', digiPin: '4P8-A11-2209', acres: 8, trees: 560, coconutType: 'Ripe Coconut', expectedYield: 7000, address: 'SF 118/3, Sethumadai', notes: 'Older tall trees' },
    { id: 'FM-0003', farmName: 'Negamam Highway Grove', ownerId: 'FRM-0002', location: 'Negamam', digiPin: '4P8-B22-3302', acres: 12, trees: 840, coconutType: 'Ripe Coconut', expectedYield: 10200, address: 'SF 45/2, Negamam', notes: 'Easy truck access' },
    { id: 'FM-0004', farmName: 'Anaimalai West Farm', ownerId: 'FRM-0003', location: 'Anaimalai', digiPin: '4P8-C33-4403', acres: 10, trees: 700, coconutType: 'Ripe Coconut', expectedYield: 8500, address: 'SF 89/1, Anaimalai', notes: 'Needs small tractor' },
    { id: 'FM-0005', farmName: 'Udumalpet Tender Estate', ownerId: 'FRM-0004', location: 'Udumalpet', digiPin: '4P9-D44-5504', acres: 16, trees: 1200, coconutType: 'Tender Coconut', expectedYield: 15000, address: 'SF 210/4, Udumalpet', notes: 'Dwarf green tender' },
    { id: 'FM-0006', farmName: 'Udumalpet South Block', ownerId: 'FRM-0004', location: 'Udumalpet', digiPin: '4P9-D44-5511', acres: 6, trees: 420, coconutType: 'Tender Coconut', expectedYield: 5200, address: 'SF 214/1, Udumalpet', notes: 'Young trees' },
    { id: 'FM-0007', farmName: 'Kinathukadavu Main Farm', ownerId: 'FRM-0005', location: 'Kinathukadavu', digiPin: '4P8-E55-6605', acres: 20, trees: 1400, coconutType: 'Ripe Coconut', expectedYield: 17500, address: 'SF 312/2, Kinathukadavu', notes: 'High Grade A ratio' },
    { id: 'FM-0008', farmName: 'Kinathukadavu Tank Plot', ownerId: 'FRM-0005', location: 'Kinathukadavu', digiPin: '4P8-E55-6612', acres: 7, trees: 490, coconutType: 'Ripe Coconut', expectedYield: 6000, address: 'SF 319/8, Kinathukadavu', notes: '' },
    { id: 'FM-0009', farmName: 'Kangayam Kopparai Farm', ownerId: 'FRM-0006', location: 'Kangayam', digiPin: '4P9-F66-7706', acres: 15, trees: 1050, coconutType: 'Ripe Coconut', expectedYield: 13000, address: 'SF 74/3, Kangayam', notes: 'Drying yard on site' },
    { id: 'FM-0010', farmName: 'Aliyar Foothills Grove', ownerId: 'FRM-0007', location: 'Aliyar', digiPin: '4P8-G77-8807', acres: 11, trees: 780, coconutType: 'Tender Coconut', expectedYield: 9500, address: 'SF 51/6, Aliyar', notes: 'Sweet tender variety' },
    { id: 'FM-0011', farmName: 'Aliyar Canal Block', ownerId: 'FRM-0007', location: 'Aliyar', digiPin: '4P8-G77-8815', acres: 9, trees: 630, coconutType: 'Ripe Coconut', expectedYield: 7800, address: 'SF 58/2, Aliyar', notes: '' },
    { id: 'FM-0012', farmName: 'Gobi Riverbank Thottam', ownerId: 'FRM-0008', location: 'Gobichettipalayam', digiPin: '4Q1-H88-9908', acres: 18, trees: 1260, coconutType: 'Ripe Coconut', expectedYield: 16000, address: 'SF 140/5, Gobi', notes: 'Well maintained' },
    { id: 'FM-0013', farmName: 'Perundurai South Farm', ownerId: 'FRM-0009', location: 'Perundurai', digiPin: '4Q1-J99-1109', acres: 10, trees: 700, coconutType: 'Ripe Coconut', expectedYield: 8200, address: 'SF 99/1, Perundurai', notes: '' },
    { id: 'FM-0014', farmName: 'Dharapuram Tender Plot', ownerId: 'FRM-0010', location: 'Dharapuram', digiPin: '4P9-K10-2210', acres: 14, trees: 980, coconutType: 'Tender Coconut', expectedYield: 11800, address: 'SF 201/3, Dharapuram', notes: 'Weekly harvest' },
    { id: 'FM-0015', farmName: 'Dharapuram North Grove', ownerId: 'FRM-0010', location: 'Dharapuram', digiPin: '4P9-K10-2218', acres: 8, trees: 560, coconutType: 'Ripe Coconut', expectedYield: 6800, address: 'SF 208/7, Dharapuram', notes: '' },
  ];

  const buyers = [
    { id: 'BYR-0001', name: 'Raghavan Nair', businessName: 'Coimbatore Central Coconut Market', buyerType: 'Market', mobile: '9843011001', email: 'raghavan@cbemarket.in', address: '18, TK Market, Coimbatore', digiPin: '4P8-M10-1001', gstNumber: '33AAACC1234A1Z1', creditLimit: 250000, creditDays: 15, openingBalance: 0, paymentTerms: '15 Days Credit', status: 'Active', distanceKm: 42 },
    { id: 'BYR-0002', name: 'Suresh Babu', businessName: 'Kaveri Virgin Coconut Oil Mills', buyerType: 'Factory', mobile: '9843011002', email: 'procurement@kaverioil.com', address: 'Plot 14, SIPCOT, Perundurai', digiPin: '4Q1-M20-2002', gstNumber: '33AAACK5678B1Z2', creditLimit: 500000, creditDays: 30, openingBalance: 0, paymentTerms: '30 Days Credit', status: 'Active', distanceKm: 88 },
    { id: 'BYR-0003', name: 'Manikandan S.', businessName: 'Madurai Meenakshi Wholesale', buyerType: 'Wholesale', mobile: '9843011003', email: 'mani@maduraicoco.in', address: '44, Mattuthavani Market, Madurai', digiPin: '5M2-M30-3003', gstNumber: '33AAACM9012C1Z3', creditLimit: 150000, creditDays: 15, openingBalance: 0, paymentTerms: '15 Days Credit', status: 'Active', distanceKm: 195 },
    { id: 'BYR-0004', name: 'Karthikeyan P.', businessName: 'Chennai Koyambedu Fresh Tenders', buyerType: 'Wholesale', mobile: '9843011004', email: 'karthik@koyambedutenders.in', address: 'Shop 88, Koyambedu Market, Chennai', digiPin: '6C1-M40-4004', gstNumber: '33AAACK3456D1Z4', creditLimit: 300000, creditDays: 10, openingBalance: 0, paymentTerms: '10 Days Credit', status: 'Active', distanceKm: 480 },
    { id: 'BYR-0005', name: 'Anandraj K.', businessName: 'Tiruppur Tender & Fruit Depot', buyerType: 'Market', mobile: '9843011005', email: 'anand@tiruppurdepot.in', address: '12, Palladam Road, Tiruppur', digiPin: '4P9-M50-5005', gstNumber: '', creditLimit: 0, creditDays: 0, openingBalance: 0, paymentTerms: 'Advance / COD', status: 'Active', distanceKm: 52 },
    { id: 'BYR-0006', name: 'Prakash Raj', businessName: 'Salem Coir & Husk Industries', buyerType: 'Factory', mobile: '9843011006', email: 'prakash@salemcoir.in', address: '9, Industrial Estate, Salem', digiPin: '4S1-M60-6006', gstNumber: '33AAACS7890E1Z5', creditLimit: 200000, creditDays: 20, openingBalance: 0, paymentTerms: '20 Days Credit', status: 'Active', distanceKm: 165 },
    { id: 'BYR-0007', name: 'Vigneshwaran T.', businessName: 'Erode Agro Copra Traders', buyerType: 'Wholesale', mobile: '9843011007', email: 'vicky@erodecopra.in', address: '65, Gandhiji Road, Erode', digiPin: '4Q1-M70-7007', gstNumber: '33AAACE2345F1Z6', creditLimit: 180000, creditDays: 15, openingBalance: 0, paymentTerms: '15 Days Credit', status: 'Active', distanceKm: 98 },
    { id: 'BYR-0008', name: 'Joseph Mathew', businessName: 'Palakkad Border Mandi', buyerType: 'Market', mobile: '9843011008', email: 'joseph@palakkadmandi.in', address: '22, Big Bazaar, Palakkad', digiPin: '4K1-M80-8008', gstNumber: '32AAACJ6789G1Z7', creditLimit: 100000, creditDays: 7, openingBalance: 0, paymentTerms: '7 Days Credit', status: 'Active', distanceKm: 48 },
    { id: 'BYR-0009', name: 'Sathish Kumar', businessName: 'Pollachi Daily Retail Hub', buyerType: 'Market', mobile: '9843011009', email: 'sathish@pollachihub.in', address: '3, Gandhi Market, Pollachi', digiPin: '4P8-M90-9009', gstNumber: '', creditLimit: 0, creditDays: 0, openingBalance: 0, paymentTerms: 'Cash on Delivery', status: 'Active', distanceKm: 8 },
    { id: 'BYR-0010', name: 'Deepak Sharma', businessName: 'Natura Desiccated Coconut Pvt Ltd', buyerType: 'Factory', mobile: '9843011010', email: 'deepak@naturacoco.com', address: 'Plot 5, Hosur Industrial Park', digiPin: '6H1-M99-1010', gstNumber: '33AAACN1122H1Z8', creditLimit: 400000, creditDays: 30, openingBalance: 0, paymentTerms: '30 Days Credit', status: 'Active', distanceKm: 280 },
  ];

  const workers = [
    // 8 Pluckers (CCP)
    { id: 'WRK-0001', name: 'Muthukumar S.', mobile: '9789001001', address: 'Sethumadai', area: 'Sethumadai / Anaimalai', workerType: 'CCP', engagementType: 'Service Provider', employeeId: null, dailySalary: 0, perJobCharge: 1200, availability: 'Available', status: 'Active' },
    { id: 'WRK-0002', name: 'Chinnasamy P.', mobile: '9789001002', address: 'Negamam', area: 'Negamam / Kinathukadavu', workerType: 'CCP', engagementType: 'Employee', employeeId: 'EMP-0005', dailySalary: 850, perJobCharge: 1100, availability: 'Available', status: 'Active' },
    { id: 'WRK-0003', name: 'Periyasamy K.', mobile: '9789001003', address: 'Udumalpet', area: 'Udumalpet / Dharapuram', workerType: 'CCP', engagementType: 'Service Provider', employeeId: null, dailySalary: 0, perJobCharge: 1300, availability: 'Available', status: 'Active' },
    { id: 'WRK-0004', name: 'Murugan T.', mobile: '9789001004', address: 'Aliyar', area: 'Aliyar / Sethumadai', workerType: 'CCP', engagementType: 'Service Provider', employeeId: null, dailySalary: 0, perJobCharge: 1150, availability: 'Busy', status: 'Active' },
    { id: 'WRK-0005', name: 'Krishnan R.', mobile: '9789001005', address: 'Kangayam', area: 'Kangayam / Perundurai', workerType: 'CCP', engagementType: 'Employee', employeeId: 'EMP-0006', dailySalary: 850, perJobCharge: 1100, availability: 'Available', status: 'Active' },
    { id: 'WRK-0006', name: 'Senthilnathan V.', mobile: '9789001006', address: 'Gobichettipalayam', area: 'Gobi / Erode', workerType: 'CCP', engagementType: 'Service Provider', employeeId: null, dailySalary: 0, perJobCharge: 1250, availability: 'Available', status: 'Active' },
    { id: 'WRK-0007', name: 'Ponnusamy M.', mobile: '9789001007', address: 'Pollachi', area: 'Pollachi / Kinathukadavu', workerType: 'CCP', engagementType: 'Service Provider', employeeId: null, dailySalary: 0, perJobCharge: 1200, availability: 'Available', status: 'Active' },
    { id: 'WRK-0008', name: 'Kuppusamy A.', mobile: '9789001008', address: 'Dharapuram', area: 'Dharapuram / Udumalpet', workerType: 'CCP', engagementType: 'Service Provider', employeeId: null, dailySalary: 0, perJobCharge: 1150, availability: 'On Leave', status: 'Inactive' },
    // 6 Husk Removers (CCH)
    { id: 'WRK-0009', name: 'Velmurugan Team (4)', mobile: '9789002001', address: 'Pollachi', area: 'Sethumadai / Anaimalai', workerType: 'CCH', engagementType: 'Service Provider', employeeId: null, dailySalary: 0, perJobCharge: 2200, availability: 'Available', status: 'Active' },
    { id: 'WRK-0010', name: 'Shanmugam Team (3)', mobile: '9789002002', address: 'Negamam', area: 'Negamam / Kinathukadavu', workerType: 'CCH', engagementType: 'Employee', employeeId: 'EMP-0007', dailySalary: 700, perJobCharge: 1800, availability: 'Available', status: 'Active' },
    { id: 'WRK-0011', name: 'Kaliappan Team (4)', mobile: '9789002003', address: 'Kangayam', area: 'Kangayam / Dharapuram', workerType: 'CCH', engagementType: 'Service Provider', employeeId: null, dailySalary: 0, perJobCharge: 2100, availability: 'Available', status: 'Active' },
    { id: 'WRK-0012', name: 'Rajan Team (3)', mobile: '9789002004', address: 'Gobi', area: 'Gobi / Perundurai', workerType: 'CCH', engagementType: 'Service Provider', employeeId: null, dailySalary: 0, perJobCharge: 1950, availability: 'Available', status: 'Active' },
    { id: 'WRK-0013', name: 'Balasubramani Team (5)', mobile: '9789002005', address: 'Pollachi', area: 'All Coimbatore', workerType: 'CCH', engagementType: 'Employee', employeeId: 'EMP-0008', dailySalary: 750, perJobCharge: 2400, availability: 'Available', status: 'Active' },
    { id: 'WRK-0014', name: 'Arjunan Team (3)', mobile: '9789002006', address: 'Udumalpet', area: 'Udumalpet', workerType: 'CCH', engagementType: 'Service Provider', employeeId: null, dailySalary: 0, perJobCharge: 1850, availability: 'Available', status: 'Active' },
  ];

  const vehicles = [
    { id: 'VEH-0001', vehicleNumber: 'TN-41-AB-4521', vehicleType: 'Eicher 14ft Truck', driverName: 'Sakthivel R.', driverMobile: '9842299001', capacityKg: 4500, ownershipType: 'Own', perTripCharge: 1200, availability: 'Available', status: 'Active' },
    { id: 'VEH-0002', vehicleNumber: 'TN-41-CD-8812', vehicleType: 'Ashok Leyland Dost', driverName: 'Ganesan M.', driverMobile: '9842299002', capacityKg: 2000, ownershipType: 'Own', perTripCharge: 850, availability: 'Available', status: 'Active' },
    { id: 'VEH-0003', vehicleNumber: 'TN-37-EF-3309', vehicleType: 'Tata 407', driverName: 'Sivakumar P.', driverMobile: '9842299003', capacityKg: 3500, ownershipType: 'Hired', perTripCharge: 1500, availability: 'Available', status: 'Active' },
    { id: 'VEH-0004', vehicleNumber: 'TN-38-GH-7741', vehicleType: 'Mahindra Bolero Pik-Up', driverName: 'Manoj K.', driverMobile: '9842299004', capacityKg: 1500, ownershipType: 'Own', perTripCharge: 700, availability: 'Available', status: 'Active' },
    { id: 'VEH-0005', vehicleNumber: 'TN-56-JK-9920', vehicleType: 'BharatBenz 12-Ton', driverName: 'Ravi Kumar', driverMobile: '9842299005', capacityKg: 10000, ownershipType: 'Hired', perTripCharge: 3200, availability: 'Available', status: 'Active' },
  ];

  const employees = [
    { id: 'EMP-0001', name: 'Aravindh Krishnan', mobile: '9842288001', designation: 'Field Supervisor', joiningDate: '2024-03-10', salaryType: 'Monthly', rate: 22000, status: 'Active' },
    { id: 'EMP-0002', name: 'Kavitha Devi R.', mobile: '9842288002', designation: 'Accounts Executive', joiningDate: '2023-11-01', salaryType: 'Monthly', rate: 24000, status: 'Active' },
    { id: 'EMP-0003', name: 'Sakthivel R.', mobile: '9842299001', designation: 'Driver', joiningDate: '2024-01-15', salaryType: 'Daily', rate: 800, status: 'Active' },
    { id: 'EMP-0004', name: 'Ganesan M.', mobile: '9842299002', designation: 'Driver', joiningDate: '2024-06-01', salaryType: 'Daily', rate: 750, status: 'Active' },
    { id: 'EMP-0005', name: 'Chinnasamy P.', mobile: '9789001002', designation: 'Plucker (CCP)', joiningDate: '2024-02-20', salaryType: 'Daily', rate: 850, status: 'Active' },
    { id: 'EMP-0006', name: 'Krishnan R.', mobile: '9789001005', designation: 'Plucker (CCP)', joiningDate: '2024-04-12', salaryType: 'Daily', rate: 850, status: 'Active' },
    { id: 'EMP-0007', name: 'Shanmugam S.', mobile: '9789002002', designation: 'Husk Remover (CCH)', joiningDate: '2024-05-05', salaryType: 'Daily', rate: 700, status: 'Active' },
    { id: 'EMP-0008', name: 'Balasubramani K.', mobile: '9789002005', designation: 'Husk Remover (CCH)', joiningDate: '2024-01-10', salaryType: 'Daily', rate: 750, status: 'Active' },
    { id: 'EMP-0009', name: 'Manoj K.', mobile: '9842299004', designation: 'Driver', joiningDate: '2025-01-08', salaryType: 'Weekly', rate: 4800, status: 'Active' },
    { id: 'EMP-0010', name: 'Suresh P.', mobile: '9842288010', designation: 'Yard Grader', joiningDate: '2024-08-18', salaryType: 'Daily', rate: 650, status: 'Active' },
    { id: 'EMP-0011', name: 'Lakshmi Narayanan', mobile: '9842288011', designation: 'Yard Grader', joiningDate: '2024-09-01', salaryType: 'Daily', rate: 650, status: 'Active' },
    { id: 'EMP-0012', name: 'Dinesh Babu', mobile: '9842288012', designation: 'Procurement Coordinator', joiningDate: '2025-02-01', salaryType: 'Weekly', rate: 5200, status: 'Active' },
  ];

  // 20 Harvest Requests spanning all statuses
  const harvestRequests = [
    // 10 Billed requests (matching the 10 purchase bills)
    { id: 'HR-0001', farmerId: 'FRM-0001', farmId: 'FM-0001', requestDate: d(24), requestedHarvestDate: d(22), coconutType: 'Ripe Coconut', expectedQty: 4200, expectedTrees: 320, source: 'Mobile App', notes: 'Ready for harvest', status: 'Billed', assignedPluckerId: 'WRK-0001', plannedDate: d(22), pluckerCharge: 1200, confirmedDate: d(22), confirmedQty: 4200, actualHarvestDate: d(22), harvestedQty: 4250, treesPlucked: 320, assignedCchId: 'WRK-0009', huskRemovalDate: d(21), labourCount: 4, huskRemovalCharge: 2200, farmerConfirmedHusk: true },
    { id: 'HR-0002', farmerId: 'FRM-0002', farmId: 'FM-0003', requestDate: d(21), requestedHarvestDate: d(19), coconutType: 'Ripe Coconut', expectedQty: 3600, expectedTrees: 280, source: 'Mobile App', notes: 'Main road side', status: 'Billed', assignedPluckerId: 'WRK-0002', plannedDate: d(19), pluckerCharge: 1100, confirmedDate: d(19), confirmedQty: 3600, actualHarvestDate: d(19), harvestedQty: 3580, treesPlucked: 275, assignedCchId: 'WRK-0010', huskRemovalDate: d(18), labourCount: 3, huskRemovalCharge: 1800, farmerConfirmedHusk: true },
    { id: 'HR-0003', farmerId: 'FRM-0004', farmId: 'FM-0005', requestDate: d(19), requestedHarvestDate: d(17), coconutType: 'Tender Coconut', expectedQty: 3000, expectedTrees: 240, source: 'Mobile App', notes: 'Sweet tender batch', status: 'Billed', assignedPluckerId: 'WRK-0003', plannedDate: d(17), pluckerCharge: 1300, confirmedDate: d(17), confirmedQty: 3000, actualHarvestDate: d(17), harvestedQty: 3000, treesPlucked: 240, tenderDeal: { agreedQty: 3000, pricePerNut: 26, totalAgreed: 78000, cargoBookingNo: 'VCG-1001', cargoDetails: 'Velaan Cargo Mini-Truck', bookingDate: d(17), cargoCharge: 1400, expectedDeliveryDate: d(16), receivedQty: 2980, diffQty: -20, diffReason: '20 damaged in transit' } },
    { id: 'HR-0004', farmerId: 'FRM-0005', farmId: 'FM-0007', requestDate: d(17), requestedHarvestDate: d(15), coconutType: 'Ripe Coconut', expectedQty: 5000, expectedTrees: 400, source: 'Mobile App', notes: 'High Grade A batch', status: 'Billed', assignedPluckerId: 'WRK-0007', plannedDate: d(15), pluckerCharge: 1200, confirmedDate: d(15), confirmedQty: 5000, actualHarvestDate: d(15), harvestedQty: 5100, treesPlucked: 400, assignedCchId: 'WRK-0013', huskRemovalDate: d(14), labourCount: 5, huskRemovalCharge: 2400, farmerConfirmedHusk: true },
    { id: 'HR-0005', farmerId: 'FRM-0006', farmId: 'FM-0009', requestDate: d(15), requestedHarvestDate: d(13), coconutType: 'Ripe Coconut', expectedQty: 3800, expectedTrees: 300, source: 'Phone', notes: 'Also has 450kg kopparai', status: 'Billed', assignedPluckerId: 'WRK-0005', plannedDate: d(13), pluckerCharge: 1100, confirmedDate: d(13), confirmedQty: 3800, actualHarvestDate: d(13), harvestedQty: 3850, treesPlucked: 300, assignedCchId: 'WRK-0011', huskRemovalDate: d(12), labourCount: 4, huskRemovalCharge: 2100, farmerConfirmedHusk: true },
    { id: 'HR-0006', farmerId: 'FRM-0007', farmId: 'FM-0010', requestDate: d(13), requestedHarvestDate: d(11), coconutType: 'Tender Coconut', expectedQty: 2500, expectedTrees: 200, source: 'Mobile App', notes: 'Aliyar tender lot', status: 'Billed', assignedPluckerId: 'WRK-0004', plannedDate: d(11), pluckerCharge: 1150, confirmedDate: d(11), confirmedQty: 2500, actualHarvestDate: d(11), harvestedQty: 2500, treesPlucked: 200, tenderDeal: { agreedQty: 2500, pricePerNut: 25, totalAgreed: 62500, cargoBookingNo: 'VCG-1002', cargoDetails: 'Velaan Cargo Van', bookingDate: d(11), cargoCharge: 1100, expectedDeliveryDate: d(10), receivedQty: 2500, diffQty: 0, diffReason: '' } },
    { id: 'HR-0007', farmerId: 'FRM-0008', farmId: 'FM-0012', requestDate: d(11), requestedHarvestDate: d(9), coconutType: 'Ripe Coconut', expectedQty: 4600, expectedTrees: 350, source: 'Mobile App', notes: '', status: 'Billed', assignedPluckerId: 'WRK-0006', plannedDate: d(9), pluckerCharge: 1250, confirmedDate: d(9), confirmedQty: 4600, actualHarvestDate: d(9), harvestedQty: 4620, treesPlucked: 350, assignedCchId: 'WRK-0012', huskRemovalDate: d(8), labourCount: 3, huskRemovalCharge: 1950, farmerConfirmedHusk: true },
    { id: 'HR-0008', farmerId: 'FRM-0003', farmId: 'FM-0004', requestDate: d(9), requestedHarvestDate: d(7), coconutType: 'Ripe Coconut', expectedQty: 2800, expectedTrees: 220, source: 'Phone', notes: 'Phone confirmed by farmer', status: 'Billed', assignedPluckerId: 'WRK-0001', plannedDate: d(7), pluckerCharge: 1200, confirmedDate: d(7), confirmedQty: 2800, actualHarvestDate: d(7), harvestedQty: 2790, treesPlucked: 215, assignedCchId: 'WRK-0009', huskRemovalDate: d(6), labourCount: 4, huskRemovalCharge: 2200, farmerConfirmedHusk: true },
    { id: 'HR-0009', farmerId: 'FRM-0010', farmId: 'FM-0014', requestDate: d(7), requestedHarvestDate: d(5), coconutType: 'Tender Coconut', expectedQty: 3200, expectedTrees: 260, source: 'Mobile App', notes: 'Dharapuram tender', status: 'Billed', assignedPluckerId: 'WRK-0003', plannedDate: d(5), pluckerCharge: 1300, confirmedDate: d(5), confirmedQty: 3200, actualHarvestDate: d(5), harvestedQty: 3200, treesPlucked: 260, tenderDeal: { agreedQty: 3200, pricePerNut: 27, totalAgreed: 86400, cargoBookingNo: 'VCG-1003', cargoDetails: 'Velaan Cargo 407', bookingDate: d(5), cargoCharge: 1600, expectedDeliveryDate: d(4), receivedQty: 3180, diffQty: -20, diffReason: 'Shortage at farm count' } },
    { id: 'HR-0010', farmerId: 'FRM-0009', farmId: 'FM-0013', requestDate: d(5), requestedHarvestDate: d(3), coconutType: 'Ripe Coconut', expectedQty: 3100, expectedTrees: 240, source: 'Phone', notes: 'Perundurai lot', status: 'Billed', assignedPluckerId: 'WRK-0005', plannedDate: d(3), pluckerCharge: 1100, confirmedDate: d(3), confirmedQty: 3100, actualHarvestDate: d(3), harvestedQty: 3120, treesPlucked: 240, assignedCchId: 'WRK-0012', huskRemovalDate: d(2), labourCount: 3, huskRemovalCharge: 1950, farmerConfirmedHusk: true },
    // 10 Active / In-progress requests across workflow stages
    { id: 'HR-0011', farmerId: 'FRM-0001', farmId: 'FM-0002', requestDate: d(3), requestedHarvestDate: d(1), coconutType: 'Ripe Coconut', expectedQty: 2600, expectedTrees: 200, source: 'Mobile App', notes: 'Ready for vehicle pickup', status: 'Ready for Collection', assignedPluckerId: 'WRK-0001', plannedDate: d(2), pluckerCharge: 1200, confirmedDate: d(2), confirmedQty: 2600, actualHarvestDate: d(2), harvestedQty: 2640, treesPlucked: 200, assignedCchId: 'WRK-0009', huskRemovalDate: d(1), labourCount: 4, huskRemovalCharge: 2200, farmerConfirmedHusk: true },
    { id: 'HR-0012', farmerId: 'FRM-0004', farmId: 'FM-0006', requestDate: d(2), requestedHarvestDate: d(0), coconutType: 'Tender Coconut', expectedQty: 1800, expectedTrees: 150, source: 'Mobile App', notes: 'Cargo booked for today', status: 'Tender Cargo Booked', assignedPluckerId: 'WRK-0003', plannedDate: d(1), pluckerCharge: 1300, confirmedDate: d(1), confirmedQty: 1800, actualHarvestDate: d(1), harvestedQty: 1800, treesPlucked: 150, tenderDeal: { agreedQty: 1800, pricePerNut: 26, totalAgreed: 46800, cargoBookingNo: 'VCG-1004', cargoDetails: 'Velaan Cargo Express', bookingDate: d(0), cargoCharge: 1200, expectedDeliveryDate: d(0) } },
    { id: 'HR-0013', farmerId: 'FRM-0005', farmId: 'FM-0008', requestDate: d(2), requestedHarvestDate: d(0), coconutType: 'Ripe Coconut', expectedQty: 2200, expectedTrees: 170, source: 'Mobile App', notes: 'Awaiting farmer confirmation on husk', status: 'Husk Removal Pending', assignedPluckerId: 'WRK-0002', plannedDate: d(1), pluckerCharge: 1100, confirmedDate: d(1), confirmedQty: 2200, actualHarvestDate: d(1), harvestedQty: 2210, treesPlucked: 170, assignedCchId: 'WRK-0010', huskRemovalDate: d(0), labourCount: 3, huskRemovalCharge: 1800, farmerConfirmedHusk: false },
    { id: 'HR-0014', farmerId: 'FRM-0007', farmId: 'FM-0011', requestDate: d(1), requestedHarvestDate: d(0), coconutType: 'Ripe Coconut', expectedQty: 2900, expectedTrees: 230, source: 'Mobile App', notes: 'Husk removal planned for tomorrow', status: 'Husk Removal Planned', assignedPluckerId: 'WRK-0004', plannedDate: d(1), pluckerCharge: 1150, confirmedDate: d(1), confirmedQty: 2900, actualHarvestDate: d(0), harvestedQty: 2920, treesPlucked: 230, assignedCchId: 'WRK-0013', huskRemovalDate: d(-1), labourCount: 5, huskRemovalCharge: 2400, farmerConfirmedHusk: false },
    { id: 'HR-0015', farmerId: 'FRM-0002', farmId: 'FM-0003', requestDate: d(1), requestedHarvestDate: d(0), coconutType: 'Ripe Coconut', expectedQty: 3400, expectedTrees: 260, source: 'Mobile App', notes: 'Plucking completed today', status: 'Plucked', assignedPluckerId: 'WRK-0007', plannedDate: d(0), pluckerCharge: 1200, confirmedDate: d(0), confirmedQty: 3400, actualHarvestDate: d(0), harvestedQty: 3420, treesPlucked: 260 },
    { id: 'HR-0016', farmerId: 'FRM-0006', farmId: 'FM-0009', requestDate: d(1), requestedHarvestDate: d(-1), coconutType: 'Ripe Coconut', expectedQty: 4000, expectedTrees: 310, source: 'Phone', notes: 'Farmer confirmed date', status: 'Harvest Confirmed', assignedPluckerId: 'WRK-0005', plannedDate: d(-1), pluckerCharge: 1100, confirmedDate: d(-1), confirmedQty: 4000 },
    { id: 'HR-0017', farmerId: 'FRM-0010', farmId: 'FM-0015', requestDate: d(0), requestedHarvestDate: d(-2), coconutType: 'Ripe Coconut', expectedQty: 2500, expectedTrees: 200, source: 'Mobile App', notes: 'Plucker assigned, waiting confirmation', status: 'Planned', assignedPluckerId: 'WRK-0003', plannedDate: d(-2), pluckerCharge: 1300 },
    { id: 'HR-0018', farmerId: 'FRM-0008', farmId: 'FM-0012', requestDate: d(0), requestedHarvestDate: d(-2), coconutType: 'Ripe Coconut', expectedQty: 3800, expectedTrees: 300, source: 'Mobile App', notes: 'Accepted as Ripe Coconut', status: 'Accepted', },
    { id: 'HR-0019', farmerId: 'FRM-0003', farmId: 'FM-0004', requestDate: d(0), requestedHarvestDate: d(-3), coconutType: '', expectedQty: 2100, expectedTrees: 180, source: 'Phone', notes: 'Farmer called this morning', status: 'New' },
    { id: 'HR-0020', farmerId: 'FRM-0009', farmId: 'FM-0013', requestDate: d(4), requestedHarvestDate: d(2), coconutType: '', expectedQty: 1200, expectedTrees: 100, source: 'Mobile App', notes: 'Too far for small batch', status: 'Declined', rejectionReason: 'Minimum 2000 nuts required for Perundurai route' },
  ];

  // 10 Purchase Bills (for HR-0001..HR-0010)
  const purchaseBills = [
    {
      id: 'PB-0001', harvestRequestId: 'HR-0001', farmerId: 'FRM-0001', farmId: 'FM-0001', date: d(21), coconutType: 'Ripe Coconut',
      gradeLines: [
        { grade: 'Grade A', count: 2200, weightKg: 1320, pricePerKg: 34, amount: 44880 },
        { grade: 'Grade B', count: 1450, weightKg: 725, pricePerKg: 30, amount: 21750 },
        { grade: 'Grade C', count: 600, weightKg: 210, pricePerKg: 24, amount: 5040 },
      ],
      kopparai: { weightKg: 0, pricePerKg: 0, amount: 0 },
      huskQty: 4250, grossAmount: 71670,
      charges: { transportCharge: 1200, deductTransport: false, pluckingCharge: 1200, deductPlucking: true, huskRemovalCharge: 2200, deductHuskRemoval: true, makamaiCharge: 1075, deductMakamai: true, otherCharge: 300, deductOther: false },
      totalDeductions: 4475, netPayable: 67195, amountPaid: 67195, paymentStatus: 'Farm Owner Paid', farmerAccepted: true,
    },
    {
      id: 'PB-0002', harvestRequestId: 'HR-0002', farmerId: 'FRM-0002', farmId: 'FM-0003', date: d(18), coconutType: 'Ripe Coconut',
      gradeLines: [
        { grade: 'Grade A', count: 1800, weightKg: 1080, pricePerKg: 34, amount: 36720 },
        { grade: 'Grade B', count: 1280, weightKg: 640, pricePerKg: 30, amount: 19200 },
        { grade: 'Grade C', count: 500, weightKg: 175, pricePerKg: 24, amount: 4200 },
      ],
      kopparai: { weightKg: 0, pricePerKg: 0, amount: 0 },
      huskQty: 3580, grossAmount: 60120,
      charges: { transportCharge: 850, deductTransport: false, pluckingCharge: 1100, deductPlucking: true, huskRemovalCharge: 1800, deductHuskRemoval: true, makamaiCharge: 902, deductMakamai: true, otherCharge: 0, deductOther: false },
      totalDeductions: 3802, netPayable: 56318, amountPaid: 56318, paymentStatus: 'Farm Owner Paid', farmerAccepted: true,
    },
    {
      id: 'PB-0003', harvestRequestId: 'HR-0003', farmerId: 'FRM-0004', farmId: 'FM-0005', date: d(16), coconutType: 'Tender Coconut',
      gradeLines: [{ grade: 'Tender', count: 2980, weightKg: 2980, pricePerKg: 26, amount: 77480 }],
      kopparai: { weightKg: 0, pricePerKg: 0, amount: 0 },
      huskQty: 0, grossAmount: 77480,
      charges: { transportCharge: 1400, deductTransport: false, pluckingCharge: 1300, deductPlucking: true, huskRemovalCharge: 0, deductHuskRemoval: false, makamaiCharge: 1162, deductMakamai: true, otherCharge: 0, deductOther: false },
      totalDeductions: 2462, netPayable: 75018, amountPaid: 75018, paymentStatus: 'Farm Owner Paid', farmerAccepted: true,
    },
    {
      id: 'PB-0004', harvestRequestId: 'HR-0004', farmerId: 'FRM-0005', farmId: 'FM-0007', date: d(14), coconutType: 'Ripe Coconut',
      gradeLines: [
        { grade: 'Grade A', count: 3100, weightKg: 1860, pricePerKg: 35, amount: 65100 },
        { grade: 'Grade B', count: 1500, weightKg: 750, pricePerKg: 31, amount: 23250 },
        { grade: 'Grade C', count: 500, weightKg: 180, pricePerKg: 25, amount: 4500 },
      ],
      kopparai: { weightKg: 0, pricePerKg: 0, amount: 0 },
      huskQty: 5100, grossAmount: 92850,
      charges: { transportCharge: 1200, deductTransport: false, pluckingCharge: 1200, deductPlucking: true, huskRemovalCharge: 2400, deductHuskRemoval: true, makamaiCharge: 1393, deductMakamai: true, otherCharge: 250, deductOther: false },
      totalDeductions: 4993, netPayable: 87857, amountPaid: 50000, paymentStatus: 'Farm Owner Part Paid', farmerAccepted: true,
    },
    {
      id: 'PB-0005', harvestRequestId: 'HR-0005', farmerId: 'FRM-0006', farmId: 'FM-0009', date: d(12), coconutType: 'Ripe Coconut',
      gradeLines: [
        { grade: 'Grade A', count: 2000, weightKg: 1200, pricePerKg: 34, amount: 40800 },
        { grade: 'Grade B', count: 1350, weightKg: 675, pricePerKg: 30, amount: 20250 },
        { grade: 'Grade C', count: 500, weightKg: 175, pricePerKg: 24, amount: 4200 },
      ],
      kopparai: { weightKg: 450, pricePerKg: 98, amount: 44100 },
      huskQty: 3850, grossAmount: 109350,
      charges: { transportCharge: 1500, deductTransport: false, pluckingCharge: 1100, deductPlucking: true, huskRemovalCharge: 2100, deductHuskRemoval: true, makamaiCharge: 1640, deductMakamai: true, otherCharge: 0, deductOther: false },
      totalDeductions: 4840, netPayable: 104510, amountPaid: 60000, paymentStatus: 'Farm Owner Part Paid', farmerAccepted: true,
    },
    {
      id: 'PB-0006', harvestRequestId: 'HR-0006', farmerId: 'FRM-0007', farmId: 'FM-0010', date: d(10), coconutType: 'Tender Coconut',
      gradeLines: [{ grade: 'Tender', count: 2500, weightKg: 2500, pricePerKg: 25, amount: 62500 }],
      kopparai: { weightKg: 0, pricePerKg: 0, amount: 0 },
      huskQty: 0, grossAmount: 62500,
      charges: { transportCharge: 1100, deductTransport: false, pluckingCharge: 1150, deductPlucking: true, huskRemovalCharge: 0, deductHuskRemoval: false, makamaiCharge: 938, deductMakamai: true, otherCharge: 0, deductOther: false },
      totalDeductions: 2088, netPayable: 60412, amountPaid: 60412, paymentStatus: 'Farm Owner Paid', farmerAccepted: true,
    },
    {
      id: 'PB-0007', harvestRequestId: 'HR-0007', farmerId: 'FRM-0008', farmId: 'FM-0012', date: d(8), coconutType: 'Ripe Coconut',
      gradeLines: [
        { grade: 'Grade A', count: 2600, weightKg: 1560, pricePerKg: 34, amount: 53040 },
        { grade: 'Grade B', count: 1520, weightKg: 760, pricePerKg: 30, amount: 22800 },
        { grade: 'Grade C', count: 500, weightKg: 180, pricePerKg: 24, amount: 4320 },
      ],
      kopparai: { weightKg: 0, pricePerKg: 0, amount: 0 },
      huskQty: 4620, grossAmount: 80160,
      charges: { transportCharge: 1500, deductTransport: false, pluckingCharge: 1250, deductPlucking: true, huskRemovalCharge: 1950, deductHuskRemoval: true, makamaiCharge: 1202, deductMakamai: true, otherCharge: 200, deductOther: false },
      totalDeductions: 4402, netPayable: 75758, amountPaid: 0, paymentStatus: 'Farm Owner Payable', farmerAccepted: true,
    },
    {
      id: 'PB-0008', harvestRequestId: 'HR-0008', farmerId: 'FRM-0003', farmId: 'FM-0004', date: d(6), coconutType: 'Ripe Coconut',
      gradeLines: [
        { grade: 'Grade A', count: 1400, weightKg: 840, pricePerKg: 34, amount: 28560 },
        { grade: 'Grade B', count: 1000, weightKg: 500, pricePerKg: 30, amount: 15000 },
        { grade: 'Grade C', count: 390, weightKg: 140, pricePerKg: 24, amount: 3360 },
      ],
      kopparai: { weightKg: 0, pricePerKg: 0, amount: 0 },
      huskQty: 0, grossAmount: 46920,
      charges: { transportCharge: 850, deductTransport: false, pluckingCharge: 1200, deductPlucking: true, huskRemovalCharge: 2200, deductHuskRemoval: true, makamaiCharge: 704, deductMakamai: true, otherCharge: 0, deductOther: false },
      totalDeductions: 4104, netPayable: 42816, amountPaid: 0, paymentStatus: 'Farm Owner Payable', farmerAccepted: true,
    },
    {
      id: 'PB-0009', harvestRequestId: 'HR-0009', farmerId: 'FRM-0010', farmId: 'FM-0014', date: d(4), coconutType: 'Tender Coconut',
      gradeLines: [{ grade: 'Tender', count: 3180, weightKg: 3180, pricePerKg: 27, amount: 85860 }],
      kopparai: { weightKg: 0, pricePerKg: 0, amount: 0 },
      huskQty: 0, grossAmount: 85860,
      charges: { transportCharge: 1600, deductTransport: false, pluckingCharge: 1300, deductPlucking: true, huskRemovalCharge: 0, deductHuskRemoval: false, makamaiCharge: 1288, deductMakamai: true, otherCharge: 0, deductOther: false },
      totalDeductions: 2588, netPayable: 83272, amountPaid: 0, paymentStatus: 'Farm Owner Payable', farmerAccepted: true,
    },
    {
      id: 'PB-0010', harvestRequestId: 'HR-0010', farmerId: 'FRM-0009', farmId: 'FM-0013', date: d(2), coconutType: 'Ripe Coconut',
      gradeLines: [
        { grade: 'Grade A', count: 1600, weightKg: 960, pricePerKg: 35, amount: 33600 },
        { grade: 'Grade B', count: 1120, weightKg: 560, pricePerKg: 31, amount: 17360 },
        { grade: 'Grade C', count: 400, weightKg: 140, pricePerKg: 25, amount: 3500 },
      ],
      kopparai: { weightKg: 220, pricePerKg: 100, amount: 22000 },
      huskQty: 3120, grossAmount: 76460,
      charges: { transportCharge: 1500, deductTransport: false, pluckingCharge: 1100, deductPlucking: true, huskRemovalCharge: 1950, deductHuskRemoval: true, makamaiCharge: 1147, deductMakamai: true, otherCharge: 0, deductOther: false },
      totalDeductions: 4197, netPayable: 72263, amountPaid: 0, paymentStatus: 'Farm Owner Payable', farmerAccepted: true,
    },
  ];

  // 20 Inventory Records linked to Purchase Bills
  const inventory = [
    { id: 'STK-0001', item: 'Ripe Coconut', grade: 'Grade A', unit: 'KG', receivedQty: 1320, weightKg: 1320, reservedQty: 0, soldQty: 1320, adjustedQty: 0, purchaseDate: d(21), farmerId: 'FRM-0001', purchaseBillId: 'PB-0001', purchaseCost: 44880, transportCharge: 600, labourCharge: 1500, makamai: 673, otherCharges: 150, totalCost: 47803, status: 'Paid' },
    { id: 'STK-0002', item: 'Ripe Coconut', grade: 'Grade B', unit: 'KG', receivedQty: 725, weightKg: 725, reservedQty: 0, soldQty: 725, adjustedQty: 0, purchaseDate: d(21), farmerId: 'FRM-0001', purchaseBillId: 'PB-0001', purchaseCost: 21750, transportCharge: 400, labourCharge: 1100, makamai: 326, otherCharges: 100, totalCost: 23676, status: 'Paid' },
    { id: 'STK-0003', item: 'Ripe Coconut', grade: 'Grade C', unit: 'KG', receivedQty: 210, weightKg: 210, reservedQty: 0, soldQty: 210, adjustedQty: 0, purchaseDate: d(21), farmerId: 'FRM-0001', purchaseBillId: 'PB-0001', purchaseCost: 5040, transportCharge: 200, labourCharge: 800, makamai: 76, otherCharges: 50, totalCost: 6166, status: 'Paid' },
    { id: 'STK-0004', item: 'Husk', grade: 'Standard', unit: 'Number', receivedQty: 4250, weightKg: 2125, reservedQty: 0, soldQty: 3000, adjustedQty: 0, purchaseDate: d(21), farmerId: 'FRM-0001', purchaseBillId: 'PB-0001', purchaseCost: 0, transportCharge: 0, labourCharge: 0, makamai: 0, otherCharges: 0, totalCost: 0, status: 'Published' },
    { id: 'STK-0005', item: 'Ripe Coconut', grade: 'Grade A', unit: 'KG', receivedQty: 1080, weightKg: 1080, reservedQty: 0, soldQty: 1080, adjustedQty: 0, purchaseDate: d(18), farmerId: 'FRM-0002', purchaseBillId: 'PB-0002', purchaseCost: 36720, transportCharge: 450, labourCharge: 1500, makamai: 551, otherCharges: 0, totalCost: 39221, status: 'Paid' },
    { id: 'STK-0006', item: 'Ripe Coconut', grade: 'Grade B', unit: 'KG', receivedQty: 640, weightKg: 640, reservedQty: 0, soldQty: 400, adjustedQty: 0, purchaseDate: d(18), farmerId: 'FRM-0002', purchaseBillId: 'PB-0002', purchaseCost: 19200, transportCharge: 250, labourCharge: 900, makamai: 288, otherCharges: 0, totalCost: 20638, status: 'Published' },
    { id: 'STK-0007', item: 'Tender Coconut', grade: 'Tender', unit: 'Number', receivedQty: 2980, weightKg: 2980, reservedQty: 0, soldQty: 2980, adjustedQty: 0, purchaseDate: d(16), farmerId: 'FRM-0004', purchaseBillId: 'PB-0003', purchaseCost: 77480, transportCharge: 1400, labourCharge: 1300, makamai: 1162, otherCharges: 0, totalCost: 81342, status: 'Paid' },
    { id: 'STK-0008', item: 'Ripe Coconut', grade: 'Grade A', unit: 'KG', receivedQty: 1860, weightKg: 1860, reservedQty: 400, soldQty: 1000, adjustedQty: 0, purchaseDate: d(14), farmerId: 'FRM-0005', purchaseBillId: 'PB-0004', purchaseCost: 65100, transportCharge: 700, labourCharge: 2000, makamai: 976, otherCharges: 150, totalCost: 68926, status: 'Published' },
    { id: 'STK-0009', item: 'Ripe Coconut', grade: 'Grade B', unit: 'KG', receivedQty: 750, weightKg: 750, reservedQty: 200, soldQty: 300, adjustedQty: 0, purchaseDate: d(14), farmerId: 'FRM-0005', purchaseBillId: 'PB-0004', purchaseCost: 23250, transportCharge: 350, labourCharge: 1000, makamai: 349, otherCharges: 100, totalCost: 25049, status: 'Published' },
    { id: 'STK-0010', item: 'Husk', grade: 'Standard', unit: 'Number', receivedQty: 5100, weightKg: 2550, reservedQty: 0, soldQty: 0, adjustedQty: 0, purchaseDate: d(14), farmerId: 'FRM-0005', purchaseBillId: 'PB-0004', purchaseCost: 0, transportCharge: 0, labourCharge: 0, makamai: 0, otherCharges: 0, totalCost: 0, status: 'Published' },
    { id: 'STK-0011', item: 'Ripe Coconut', grade: 'Grade A', unit: 'KG', receivedQty: 1200, weightKg: 1200, reservedQty: 0, soldQty: 600, adjustedQty: 0, purchaseDate: d(12), farmerId: 'FRM-0006', purchaseBillId: 'PB-0005', purchaseCost: 40800, transportCharge: 600, labourCharge: 1500, makamai: 612, otherCharges: 0, totalCost: 43512, status: 'Published' },
    { id: 'STK-0012', item: 'Kopparai', grade: 'Kopparai', unit: 'KG', receivedQty: 450, weightKg: 450, reservedQty: 0, soldQty: 250, adjustedQty: 0, purchaseDate: d(12), farmerId: 'FRM-0006', purchaseBillId: 'PB-0005', purchaseCost: 44100, transportCharge: 400, labourCharge: 500, makamai: 662, otherCharges: 0, totalCost: 45662, status: 'Published' },
    { id: 'STK-0013', item: 'Tender Coconut', grade: 'Tender', unit: 'Number', receivedQty: 2500, weightKg: 2500, reservedQty: 500, soldQty: 1200, adjustedQty: 0, purchaseDate: d(10), farmerId: 'FRM-0007', purchaseBillId: 'PB-0006', purchaseCost: 62500, transportCharge: 1100, labourCharge: 1150, makamai: 938, otherCharges: 0, totalCost: 65688, status: 'Published' },
    { id: 'STK-0014', item: 'Ripe Coconut', grade: 'Grade A', unit: 'KG', receivedQty: 1560, weightKg: 1560, reservedQty: 300, soldQty: 0, adjustedQty: 0, purchaseDate: d(8), farmerId: 'FRM-0008', purchaseBillId: 'PB-0007', purchaseCost: 53040, transportCharge: 800, labourCharge: 1800, makamai: 796, otherCharges: 100, totalCost: 56536, status: 'Published' },
    { id: 'STK-0015', item: 'Ripe Coconut', grade: 'Grade B', unit: 'KG', receivedQty: 760, weightKg: 760, reservedQty: 0, soldQty: 0, adjustedQty: 0, purchaseDate: d(8), farmerId: 'FRM-0008', purchaseBillId: 'PB-0007', purchaseCost: 22800, transportCharge: 450, labourCharge: 950, makamai: 342, otherCharges: 100, totalCost: 24642, status: 'Published' },
    { id: 'STK-0016', item: 'Ripe Coconut', grade: 'Grade A', unit: 'KG', receivedQty: 840, weightKg: 840, reservedQty: 0, soldQty: 0, adjustedQty: 0, purchaseDate: d(6), farmerId: 'FRM-0003', purchaseBillId: 'PB-0008', purchaseCost: 28560, transportCharge: 500, labourCharge: 1800, makamai: 428, otherCharges: 0, totalCost: 31288, status: 'In Inventory' },
    { id: 'STK-0017', item: 'Tender Coconut', grade: 'Tender', unit: 'Number', receivedQty: 3180, weightKg: 3180, reservedQty: 400, soldQty: 0, adjustedQty: 0, purchaseDate: d(4), farmerId: 'FRM-0010', purchaseBillId: 'PB-0009', purchaseCost: 85860, transportCharge: 1600, labourCharge: 1300, makamai: 1288, otherCharges: 0, totalCost: 90048, status: 'Published' },
    { id: 'STK-0018', item: 'Ripe Coconut', grade: 'Grade A', unit: 'KG', receivedQty: 960, weightKg: 960, reservedQty: 0, soldQty: 0, adjustedQty: 0, purchaseDate: d(2), farmerId: 'FRM-0009', purchaseBillId: 'PB-0010', purchaseCost: 33600, transportCharge: 700, labourCharge: 1500, makamai: 504, otherCharges: 0, totalCost: 36304, status: 'Published' },
    { id: 'STK-0019', item: 'Ripe Coconut', grade: 'Grade B', unit: 'KG', receivedQty: 560, weightKg: 560, reservedQty: 0, soldQty: 0, adjustedQty: 0, purchaseDate: d(2), farmerId: 'FRM-0009', purchaseBillId: 'PB-0010', purchaseCost: 17360, transportCharge: 400, labourCharge: 900, makamai: 260, otherCharges: 0, totalCost: 18920, status: 'Published' },
    { id: 'STK-0020', item: 'Kopparai', grade: 'Kopparai', unit: 'KG', receivedQty: 220, weightKg: 220, reservedQty: 0, soldQty: 0, adjustedQty: 0, purchaseDate: d(2), farmerId: 'FRM-0009', purchaseBillId: 'PB-0010', purchaseCost: 22000, transportCharge: 400, labourCharge: 650, makamai: 330, otherCharges: 0, totalCost: 23380, status: 'Published' },
  ];

  const stockMovements = [
    { id: 'MOV-0001', stockId: 'STK-0001', type: 'Stock In', qty: 1320, reference: 'PB-0001', date: d(21), notes: 'Received from Kandasamy Gounder' },
    { id: 'MOV-0002', stockId: 'STK-0001', type: 'Stock Out', qty: 1320, reference: 'INV-0001', date: d(20), notes: 'Sold to Coimbatore Central Coconut Market' },
    { id: 'MOV-0003', stockId: 'STK-0008', type: 'Stock In', qty: 1860, reference: 'PB-0004', date: d(14), notes: 'Received from Ramasamy Naicker' },
    { id: 'MOV-0004', stockId: 'STK-0008', type: 'Reservation', qty: 400, reference: 'ORD-0011', date: d(1), notes: 'Reserved via Buyer Portal' },
    { id: 'MOV-0005', stockId: 'STK-0013', type: 'Reservation', qty: 500, reference: 'ORD-0012', date: d(1), notes: 'Reserved for Chennai Koyambedu Fresh Tenders' },
  ];

  const catalogue = [
    { id: 'CAT-0001', name: 'Pollachi Ripe Coconut - Grade A', coconutType: 'Ripe Coconut', grade: 'Grade A', unit: 'KG', gstPercent: 0, sellingPrice: 42, published: true, imageBg: 'bg-emerald-100', description: 'Large mature coconuts (>550g), ideal for retail & oil mills' },
    { id: 'CAT-0002', name: 'Pollachi Ripe Coconut - Grade B', coconutType: 'Ripe Coconut', grade: 'Grade B', unit: 'KG', gstPercent: 0, sellingPrice: 37, published: true, imageBg: 'bg-green-100', description: 'Medium mature coconuts (400-550g)' },
    { id: 'CAT-0003', name: 'Pollachi Ripe Coconut - Grade C', coconutType: 'Ripe Coconut', grade: 'Grade C', unit: 'KG', gstPercent: 0, sellingPrice: 30, published: false, imageBg: 'bg-lime-100', description: 'Sorting & small coconuts' },
    { id: 'CAT-0004', name: 'Fresh Green Tender Coconut', coconutType: 'Tender Coconut', grade: 'Tender', unit: 'Number', gstPercent: 0, sellingPrice: 34, published: true, imageBg: 'bg-teal-100', description: 'Sweet Udumalpet & Aliyar tender coconuts' },
    { id: 'CAT-0005', name: 'Sun-Dried Kopparai (Copra)', coconutType: 'Kopparai', grade: 'Kopparai', unit: 'KG', gstPercent: 5, sellingPrice: 115, published: true, imageBg: 'bg-amber-100', description: 'High oil content milling copra' },
    { id: 'CAT-0006', name: 'Dry Coconut Husk', coconutType: 'Husk', grade: 'Standard', unit: 'Number', gstPercent: 5, sellingPrice: 3.5, published: true, imageBg: 'bg-stone-100', description: 'Coir fibre & pith grade husk' },
  ];

  const reservations = [
    { id: 'RES-0001', orderId: 'ORD-0011', stockId: 'STK-0008', buyerId: 'BYR-0001', qty: 400, status: 'Active', createdAt: dtISO(1), expiresAt: dtISO(-1) },
    { id: 'RES-0002', orderId: 'ORD-0009', stockId: 'STK-0009', buyerId: 'BYR-0003', qty: 200, status: 'Active', createdAt: dtISO(1), expiresAt: dtISO(-1) },
    { id: 'RES-0003', orderId: 'ORD-0012', stockId: 'STK-0013', buyerId: 'BYR-0004', qty: 500, status: 'Active', createdAt: dtISO(0), expiresAt: dtISO(-1) },
    { id: 'RES-0004', orderId: 'ORD-0013', stockId: 'STK-0014', buyerId: 'BYR-0002', qty: 300, status: 'Active', createdAt: dtISO(0), expiresAt: dtISO(-1) },
    { id: 'RES-0005', orderId: 'ORD-0014', stockId: 'STK-0017', buyerId: 'BYR-0005', qty: 400, status: 'Active', createdAt: dtISO(0), expiresAt: dtISO(-1) },
  ];

  // 10 Sales Invoices (linked to buyers & stock)
  const salesInvoices = [
    { id: 'INV-0001', orderId: 'ORD-0001', buyerId: 'BYR-0001', date: d(20), dueDate: d(5), items: [{ stockId: 'STK-0001', productName: 'Pollachi Ripe Coconut - Grade A', grade: 'Grade A', quantity: 1320, unit: 'KG', unitPrice: 42, gstPercent: 0, gstAmount: 0, lineTotal: 55440 }], subtotal: 55440, totalGst: 0, deliveryCharge: 950, discount: 0, grandTotal: 56390, amountPaid: 56390, paymentTerms: 'Credit', paymentStatus: 'Paid', deliveryStatus: 'Delivered' },
    { id: 'INV-0002', orderId: 'ORD-0002', buyerId: 'BYR-0002', date: d(19), dueDate: d(-11), items: [{ stockId: 'STK-0002', productName: 'Pollachi Ripe Coconut - Grade B', grade: 'Grade B', quantity: 725, unit: 'KG', unitPrice: 37, gstPercent: 0, gstAmount: 0, lineTotal: 26825 }, { stockId: 'STK-0003', productName: 'Pollachi Ripe Coconut - Grade C', grade: 'Grade C', quantity: 210, unit: 'KG', unitPrice: 30, gstPercent: 0, gstAmount: 0, lineTotal: 6300 }], subtotal: 33125, totalGst: 0, deliveryCharge: 1350, discount: 0, grandTotal: 34475, amountPaid: 34475, paymentTerms: 'Credit', paymentStatus: 'Paid', deliveryStatus: 'Delivered' },
    { id: 'INV-0003', orderId: 'ORD-0003', buyerId: 'BYR-0006', date: d(18), dueDate: d(-2), items: [{ stockId: 'STK-0004', productName: 'Dry Coconut Husk', grade: 'Standard', quantity: 3000, unit: 'Number', unitPrice: 3.5, gstPercent: 5, gstAmount: 525, lineTotal: 11025 }], subtotal: 10500, totalGst: 525, deliveryCharge: 1800, discount: 0, grandTotal: 12825, amountPaid: 12825, paymentTerms: 'Credit', paymentStatus: 'Paid', deliveryStatus: 'Delivered' },
    { id: 'INV-0004', orderId: 'ORD-0004', buyerId: 'BYR-0001', date: d(17), dueDate: d(2), items: [{ stockId: 'STK-0005', productName: 'Pollachi Ripe Coconut - Grade A', grade: 'Grade A', quantity: 1080, unit: 'KG', unitPrice: 42, gstPercent: 0, gstAmount: 0, lineTotal: 45360 }], subtotal: 45360, totalGst: 0, deliveryCharge: 950, discount: 0, grandTotal: 46310, amountPaid: 46310, paymentTerms: 'Credit', paymentStatus: 'Paid', deliveryStatus: 'Delivered' },
    { id: 'INV-0005', orderId: 'ORD-0005', buyerId: 'BYR-0004', date: d(15), dueDate: d(5), items: [{ stockId: 'STK-0007', productName: 'Fresh Green Tender Coconut', grade: 'Tender', quantity: 2980, unit: 'Number', unitPrice: 34, gstPercent: 0, gstAmount: 0, lineTotal: 101320 }], subtotal: 101320, totalGst: 0, deliveryCharge: 3200, discount: 500, grandTotal: 104020, amountPaid: 70000, paymentTerms: 'Credit', paymentStatus: 'Part paid', deliveryStatus: 'Delivered' },
    { id: 'INV-0006', orderId: 'ORD-0006', buyerId: 'BYR-0003', date: d(18), dueDate: d(3), items: [{ stockId: 'STK-0006', productName: 'Pollachi Ripe Coconut - Grade B', grade: 'Grade B', quantity: 400, unit: 'KG', unitPrice: 37, gstPercent: 0, gstAmount: 0, lineTotal: 14800 }], subtotal: 14800, totalGst: 0, deliveryCharge: 1500, discount: 0, grandTotal: 16300, amountPaid: 0, paymentTerms: 'Credit', paymentStatus: 'Buyer Outstanding', deliveryStatus: 'Delivered' }, // Overdue!
    { id: 'INV-0007', orderId: 'ORD-0007', buyerId: 'BYR-0002', date: d(11), dueDate: d(-19), items: [{ stockId: 'STK-0008', productName: 'Pollachi Ripe Coconut - Grade A', grade: 'Grade A', quantity: 1000, unit: 'KG', unitPrice: 42, gstPercent: 0, gstAmount: 0, lineTotal: 42000 }], subtotal: 42000, totalGst: 0, deliveryCharge: 1350, discount: 0, grandTotal: 43350, amountPaid: 20000, paymentStatus: 'Part paid', paymentTerms: 'Credit', deliveryStatus: 'Delivered' },
    { id: 'INV-0008', orderId: 'ORD-0008', buyerId: 'BYR-0007', date: d(10), dueDate: d(-5), items: [{ stockId: 'STK-0012', productName: 'Sun-Dried Kopparai (Copra)', grade: 'Kopparai', quantity: 250, unit: 'KG', unitPrice: 115, gstPercent: 5, gstAmount: 1437.5, lineTotal: 30187.5 }], subtotal: 28750, totalGst: 1437.5, deliveryCharge: 1350, discount: 0, grandTotal: 31537.5, amountPaid: 0, paymentTerms: 'Credit', paymentStatus: 'Buyer Outstanding', deliveryStatus: 'Delivered' },
    { id: 'INV-0009', orderId: 'ORD-0009', buyerId: 'BYR-0008', date: d(7), dueDate: d(0), items: [{ stockId: 'STK-0011', productName: 'Pollachi Ripe Coconut - Grade A', grade: 'Grade A', quantity: 600, unit: 'KG', unitPrice: 42, gstPercent: 0, gstAmount: 0, lineTotal: 25200 }, { stockId: 'STK-0009', productName: 'Pollachi Ripe Coconut - Grade B', grade: 'Grade B', quantity: 300, unit: 'KG', unitPrice: 37, gstPercent: 0, gstAmount: 0, lineTotal: 11100 }], subtotal: 36300, totalGst: 0, deliveryCharge: 1350, discount: 0, grandTotal: 37650, amountPaid: 37650, paymentTerms: 'Advance', paymentStatus: 'Paid', deliveryStatus: 'Delivered' },
    { id: 'INV-0010', orderId: 'ORD-0010', buyerId: 'BYR-0009', date: d(2), dueDate: d(2), items: [{ stockId: 'STK-0013', productName: 'Fresh Green Tender Coconut', grade: 'Tender', quantity: 1200, unit: 'Number', unitPrice: 34, gstPercent: 0, gstAmount: 0, lineTotal: 40800 }], subtotal: 40800, totalGst: 0, deliveryCharge: 450, discount: 0, grandTotal: 41250, amountPaid: 0, paymentTerms: 'Cash on Delivery', paymentStatus: 'Buyer Outstanding', deliveryStatus: 'Dispatched' },
  ];

  // 15 Buyer Orders
  const orders = [
    ...salesInvoices.map((inv, idx) => ({
      id: inv.orderId,
      buyerId: inv.buyerId,
      orderDate: inv.date,
      source: idx % 2 === 0 ? 'Buyer Portal' : 'Direct Sale',
      items: inv.items,
      deliveryCharge: inv.deliveryCharge,
      grandTotal: inv.grandTotal,
      paymentType: inv.paymentTerms,
      deliveryAddress: buyers.find((b) => b.id === inv.buyerId)?.address || '',
      status: inv.deliveryStatus === 'Delivered' ? 'Delivered' : 'Invoiced',
      invoiceId: inv.id,
    })),
    { id: 'ORD-0011', buyerId: 'BYR-0001', orderDate: d(1), source: 'Buyer Portal', items: [{ stockId: 'STK-0008', productName: 'Pollachi Ripe Coconut - Grade A', grade: 'Grade A', quantity: 400, unit: 'KG', unitPrice: 42, gstPercent: 0 }], deliveryCharge: 450, grandTotal: 17250, paymentType: 'Credit', deliveryAddress: '18, TK Market, Coimbatore', status: 'Reserved', invoiceId: null },
    { id: 'ORD-0012', buyerId: 'BYR-0004', orderDate: d(0), source: 'Buyer Portal', items: [{ stockId: 'STK-0013', productName: 'Fresh Green Tender Coconut', grade: 'Tender', quantity: 500, unit: 'Number', unitPrice: 34, gstPercent: 0 }], deliveryCharge: 1350, grandTotal: 18350, paymentType: 'Credit', deliveryAddress: 'Shop 88, Koyambedu Market, Chennai', status: 'Reserved', invoiceId: null },
    { id: 'ORD-0013', buyerId: 'BYR-0002', orderDate: d(0), source: 'Buyer Portal', items: [{ stockId: 'STK-0014', productName: 'Pollachi Ripe Coconut - Grade A', grade: 'Grade A', quantity: 300, unit: 'KG', unitPrice: 42, gstPercent: 0 }], deliveryCharge: 1350, grandTotal: 13950, paymentType: 'Credit', deliveryAddress: 'Plot 14, SIPCOT, Perundurai', status: 'Reserved', invoiceId: null },
    { id: 'ORD-0014', buyerId: 'BYR-0005', orderDate: d(0), source: 'Buyer Portal', items: [{ stockId: 'STK-0017', productName: 'Fresh Green Tender Coconut', grade: 'Tender', quantity: 400, unit: 'Number', unitPrice: 34, gstPercent: 0 }], deliveryCharge: 450, grandTotal: 14050, paymentType: 'Cash on Delivery', deliveryAddress: '12, Palladam Road, Tiruppur', status: 'Reserved', invoiceId: null },
    { id: 'ORD-0015', buyerId: 'BYR-0010', orderDate: d(0), source: 'Buyer Portal', items: [{ stockId: 'STK-0012', productName: 'Sun-Dried Kopparai (Copra)', grade: 'Kopparai', quantity: 2000, unit: 'KG', unitPrice: 115, gstPercent: 5 }], deliveryCharge: 2400, grandTotal: 243900, paymentType: 'Credit', deliveryAddress: 'Plot 5, Hosur Industrial Park', status: 'Stock Shortage Request', invoiceId: null, notes: 'Requested 2000kg Kopparai; only 420kg available' },
  ];

  const deliveries = salesInvoices.map((inv, idx) => ({
    id: `DEL-${String(idx + 1).padStart(4, '0')}`,
    orderId: inv.orderId,
    invoiceId: inv.id,
    buyerId: inv.buyerId,
    vehicleId: vehicles[idx % vehicles.length].id,
    driverName: vehicles[idx % vehicles.length].driverName,
    dispatchDate: inv.date,
    deliveryDate: inv.deliveryStatus === 'Delivered' ? inv.date : null,
    status: inv.deliveryStatus,
    paymentMode: inv.paymentTerms,
    codCollected: 0,
    deliveredQty: inv.items.reduce((s, i) => s + i.quantity, 0),
    signatureDataUrl: inv.deliveryStatus === 'Delivered' ? 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="160" height="50"><path d="M10 35 Q 40 10, 70 30 T 140 25" stroke="%23176B45" stroke-width="2" fill="none"/></svg>' : '',
    photoDataUrl: inv.deliveryStatus === 'Delivered' ? 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><rect width="120" height="80" fill="%23EAF5ED"/><text x="12" y="45" font-size="11" fill="%23176B45">POD Photo Verified</text></svg>' : '',
    notes: inv.deliveryStatus === 'Delivered' ? 'Signed & received at buyer yard' : 'In transit to Pollachi Daily Retail Hub',
  }));

  const supplierPayments = [
    { id: 'SPAY-0001', farmerId: 'FRM-0001', billIds: ['PB-0001'], date: d(20), amount: 67195, mode: 'UPI', reference: 'UPI-452100981', notes: 'Full settlement PB-0001' },
    { id: 'SPAY-0002', farmerId: 'FRM-0002', billIds: ['PB-0002'], date: d(17), amount: 56318, mode: 'Bank Transfer', reference: 'NEFT-8821901', notes: 'Full settlement PB-0002' },
    { id: 'SPAY-0003', farmerId: 'FRM-0004', billIds: ['PB-0003'], date: d(15), amount: 75018, mode: 'Bank Transfer', reference: 'IMPS-330129', notes: 'Tender coconut payout' },
    { id: 'SPAY-0004', farmerId: 'FRM-0005', billIds: ['PB-0004'], date: d(12), amount: 50000, mode: 'UPI', reference: 'UPI-774512003', notes: 'Part payment PB-0004' },
    { id: 'SPAY-0005', farmerId: 'FRM-0006', billIds: ['PB-0005'], date: d(10), amount: 60000, mode: 'Cash', reference: 'CASH-ACK-05', notes: 'Cash paid with farmer acknowledgement' },
    { id: 'SPAY-0006', farmerId: 'FRM-0007', billIds: ['PB-0006'], date: d(9), amount: 60412, mode: 'UPI', reference: 'UPI-990123456', notes: 'Full settlement PB-0006' },
  ];

  const buyerPayments = [
    { id: 'BPAY-0001', buyerId: 'BYR-0001', invoiceIds: ['INV-0001'], date: d(18), amount: 56390, mode: 'Bank Transfer', reference: 'NEFT-990112', notes: 'Full payment INV-0001' },
    { id: 'BPAY-0002', buyerId: 'BYR-0002', invoiceIds: ['INV-0002'], date: d(16), amount: 34475, mode: 'Bank Transfer', reference: 'RTGS-445120', notes: 'Full payment INV-0002' },
    { id: 'BPAY-0003', buyerId: 'BYR-0006', invoiceIds: ['INV-0003'], date: d(15), amount: 12825, mode: 'UPI', reference: 'UPI-11223344', notes: 'Husk invoice cleared' },
    { id: 'BPAY-0004', buyerId: 'BYR-0001', invoiceIds: ['INV-0004'], date: d(14), amount: 46310, mode: 'Cheque', reference: 'CHQ-554012', notes: 'KVB Cheque cleared' },
    { id: 'BPAY-0005', buyerId: 'BYR-0004', invoiceIds: ['INV-0005'], date: d(11), amount: 70000, mode: 'Bank Transfer', reference: 'NEFT-778899', notes: 'Part payment INV-0005' },
    { id: 'BPAY-0006', buyerId: 'BYR-0002', invoiceIds: ['INV-0007'], date: d(8), amount: 20000, mode: 'UPI', reference: 'UPI-66554433', notes: 'Part payment INV-0007' },
    { id: 'BPAY-0007', buyerId: 'BYR-0008', invoiceIds: ['INV-0009'], date: d(7), amount: 37650, mode: 'UPI', reference: 'UPI-88990011', notes: 'Advance payment INV-0009' },
  ];

  const attendance = [
    { id: 'ATT-0001', employeeId: 'EMP-0001', date: d(0), status: 'Present' },
    { id: 'ATT-0002', employeeId: 'EMP-0002', date: d(0), status: 'Present' },
    { id: 'ATT-0003', employeeId: 'EMP-0003', date: d(0), status: 'Present' },
    { id: 'ATT-0004', employeeId: 'EMP-0004', date: d(0), status: 'Present' },
    { id: 'ATT-0005', employeeId: 'EMP-0005', date: d(0), status: 'Present' },
    { id: 'ATT-0006', employeeId: 'EMP-0006', date: d(0), status: 'Half Day' },
    { id: 'ATT-0007', employeeId: 'EMP-0007', date: d(0), status: 'Present' },
    { id: 'ATT-0008', employeeId: 'EMP-0008', date: d(0), status: 'Present' },
    { id: 'ATT-0009', employeeId: 'EMP-0009', date: d(0), status: 'Present' },
    { id: 'ATT-0010', employeeId: 'EMP-0010', date: d(0), status: 'Absent' },
  ];

  const salaryPayments = [
    { id: 'SAL-0001', employeeId: 'EMP-0001', period: 'Previous Month', daysPresent: 26, calculatedAmount: 22000, paidAmount: 22000, approved: true, status: 'Paid', date: d(5), mode: 'Bank Transfer' },
    { id: 'SAL-0002', employeeId: 'EMP-0002', period: 'Previous Month', daysPresent: 26, calculatedAmount: 24000, paidAmount: 24000, approved: true, status: 'Paid', date: d(5), mode: 'Bank Transfer' },
    { id: 'SAL-0003', employeeId: 'EMP-0003', period: 'Week 1-2', daysPresent: 12, calculatedAmount: 9600, paidAmount: 9600, approved: true, status: 'Paid', date: d(3), mode: 'UPI' },
    { id: 'SAL-0004', employeeId: 'EMP-0005', period: 'Week 1-2', daysPresent: 11, calculatedAmount: 9350, paidAmount: 9350, approved: true, status: 'Paid', date: d(3), mode: 'Cash' },
  ];

  const expenses = [
    { id: 'EXP-0001', date: d(18), category: 'Fuel', description: 'Diesel for TN-41-AB-4521 & TN-41-CD-8812', amount: 8500, paidMode: 'UPI', reference: 'FUEL-101' },
    { id: 'EXP-0002', date: d(15), category: 'Rent', description: 'Pollachi Market Yard Godown Rent', amount: 18000, paidMode: 'Bank Transfer', reference: 'RENT-NOV' },
    { id: 'EXP-0003', date: d(12), category: 'Electricity', description: 'TNEB Yard & Weighing Scale Power', amount: 2400, paidMode: 'UPI', reference: 'TNEB-881' },
    { id: 'EXP-0004', date: d(9), category: 'Maintenance', description: 'Truck servicing & tyre alignment', amount: 4200, paidMode: 'Cash', reference: 'MAINT-09' },
    { id: 'EXP-0005', date: d(6), category: 'Promotion', description: 'WhatsApp Business & Buyer Catalogue Flyers', amount: 1800, paidMode: 'UPI', reference: 'PROMO-02' },
    { id: 'EXP-0006', date: d(2), category: 'Fuel', description: 'Diesel for Dharapuram & Perundurai trips', amount: 6200, paidMode: 'Cash', reference: 'FUEL-109' },
  ];

  const messageHistory = [
    { id: 'MSG-0001', date: dtISO(2), channel: 'WhatsApp', recipientType: 'Plucker', recipientId: 'WRK-0001', recipientName: 'Muthukumar S.', content: 'Day Plan: Sethumadai River Plot (Kandasamy Gounder, 4P8-A11-2209) - 2600 nuts', status: 'Prepared / Logged' },
    { id: 'MSG-0002', date: dtISO(1), channel: 'WhatsApp', recipientType: 'Buyer', recipientId: 'BYR-0001', recipientName: 'Coimbatore Central Coconut Market', content: 'Hello Raghavan Nair, Today available coconut stock: Pollachi Ripe Coconut - Grade A (460 KG @ Rs.42/KG).', status: 'Prepared / Logged' },
    { id: 'MSG-0003', date: dtISO(1), channel: 'SMS', recipientType: 'Farm Owner', recipientId: 'FRM-0003', recipientName: 'Palanisamy M.', content: 'Purchase Bill PB-0008 generated for Rs.46,920 (Net Payable Rs.42,816).', status: 'Prepared / Logged' },
  ];

  return {
    [STORAGE_KEYS.TRADER_PROFILE]: traderProfile,
    [STORAGE_KEYS.SETTINGS]: settings,
    [STORAGE_KEYS.FARM_OWNERS]: farmOwners,
    [STORAGE_KEYS.FARMS]: farms,
    [STORAGE_KEYS.BUYERS]: buyers,
    [STORAGE_KEYS.WORKERS]: workers,
    [STORAGE_KEYS.VEHICLES]: vehicles,
    [STORAGE_KEYS.EMPLOYEES]: employees,
    [STORAGE_KEYS.HARVEST_REQUESTS]: harvestRequests,
    [STORAGE_KEYS.HARVEST_PLANS]: [],
    [STORAGE_KEYS.COLLECTIONS]: [],
    [STORAGE_KEYS.PURCHASE_BILLS]: purchaseBills,
    [STORAGE_KEYS.INVENTORY]: inventory,
    [STORAGE_KEYS.STOCK_MOVEMENTS]: stockMovements,
    [STORAGE_KEYS.RESERVATIONS]: reservations,
    [STORAGE_KEYS.CATALOGUE]: catalogue,
    [STORAGE_KEYS.ORDERS]: orders,
    [STORAGE_KEYS.SALES_INVOICES]: salesInvoices,
    [STORAGE_KEYS.DELIVERIES]: deliveries,
    [STORAGE_KEYS.SUPPLIER_PAYMENTS]: supplierPayments,
    [STORAGE_KEYS.BUYER_PAYMENTS]: buyerPayments,
    [STORAGE_KEYS.ATTENDANCE]: attendance,
    [STORAGE_KEYS.SALARY_PAYMENTS]: salaryPayments,
    [STORAGE_KEYS.EXPENSES]: expenses,
    [STORAGE_KEYS.MESSAGE_HISTORY]: messageHistory,
  };
}
