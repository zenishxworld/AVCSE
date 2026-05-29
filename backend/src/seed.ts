import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Akshar Visa database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('Admin@123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@aksharvisa.com' },
    update: {},
    create: {
      email: 'admin@aksharvisa.com',
      password: adminPassword,
      name: 'Akshar Admin',
      role: 'ADMIN',
    },
  });
  console.log('✅ Admin user created:', admin.email);

  // Create consultant user
  const consultantPassword = await bcrypt.hash('Consultant@123', 12);
  const consultant = await prisma.user.upsert({
    where: { email: 'consultant@aksharvisa.com' },
    update: {},
    create: {
      email: 'consultant@aksharvisa.com',
      password: consultantPassword,
      name: 'Visa Consultant',
      role: 'CONSULTANT',
    },
  });
  console.log('✅ Consultant user created:', consultant.email);

  // Create B2B Partners
  const partners = await Promise.all([
    prisma.partner.upsert({
      where: { code: 'EDU360' },
      update: {},
      create: {
        name: 'Education 360',
        code: 'EDU360',
        contactName: 'John Smith',
        contactEmail: 'john@edu360.com',
        contactPhone: '+44 20 1234 5678',
        website: 'https://edu360.com',
        notes: 'UK and Australia specialist',
      },
    }),
    prisma.partner.upsert({
      where: { code: 'GLOPTH' },
      update: {},
      create: {
        name: 'Global Pathways',
        code: 'GLOPTH',
        contactName: 'Sarah Johnson',
        contactEmail: 'sarah@globalpathways.com',
        contactPhone: '+44 20 9876 5432',
        website: 'https://globalpathways.com',
        notes: 'Canada and USA specialist',
      },
    }),
    prisma.partner.upsert({
      where: { code: 'UNIDIR' },
      update: {},
      create: {
        name: 'UniDirect',
        code: 'UNIDIR',
        contactName: 'Michael Brown',
        contactEmail: 'michael@unidirect.com',
        contactPhone: '+44 20 5555 4444',
        website: 'https://unidirect.com',
        notes: 'Europe specialist',
      },
    }),
    prisma.partner.upsert({
      where: { code: 'APEXED' },
      update: {},
      create: {
        name: 'Apex Education',
        code: 'APEXED',
        contactName: 'Emma Davis',
        contactEmail: 'emma@apexeducation.com',
        website: 'https://apexeducation.com',
      },
    }),
  ]);
  console.log(`✅ ${partners.length} partners created`);

  // Sample Universities
  const universities = await Promise.all([
    prisma.university.upsert({
      where: { name: 'Coventry University' },
      update: {},
      create: { name: 'Coventry University', country: 'United Kingdom', city: 'Coventry' },
    }),
    prisma.university.upsert({
      where: { name: 'University of Birmingham' },
      update: {},
      create: { name: 'University of Birmingham', country: 'United Kingdom', city: 'Birmingham' },
    }),
    prisma.university.upsert({
      where: { name: 'University of Toronto' },
      update: {},
      create: { name: 'University of Toronto', country: 'Canada', city: 'Toronto' },
    }),
    prisma.university.upsert({
      where: { name: 'University of Melbourne' },
      update: {},
      create: { name: 'University of Melbourne', country: 'Australia', city: 'Melbourne' },
    }),
    prisma.university.upsert({
      where: { name: 'Dublin City University' },
      update: {},
      create: { name: 'Dublin City University', country: 'Ireland', city: 'Dublin' },
    }),
  ]);
  console.log(`✅ ${universities.length} universities created`);

  // Sample Courses
  const courses = await Promise.all([
    prisma.course.upsert({
      where: { name_universityId: { name: 'MSc Computer Science', universityId: universities[0].id } },
      update: {},
      create: { name: 'MSc Computer Science', universityId: universities[0].id, level: 'Masters', duration: '1 year', intake: 'September 2024' },
    }),
    prisma.course.upsert({
      where: { name_universityId: { name: 'MBA', universityId: universities[0].id } },
      update: {},
      create: { name: 'MBA', universityId: universities[0].id, level: 'Masters', duration: '1 year', intake: 'January 2024' },
    }),
    prisma.course.upsert({
      where: { name_universityId: { name: 'MSc Data Science', universityId: universities[1].id } },
      update: {},
      create: { name: 'MSc Data Science', universityId: universities[1].id, level: 'Masters', duration: '1 year', intake: 'September 2024' },
    }),
    prisma.course.upsert({
      where: { name_universityId: { name: 'BEng Computer Engineering', universityId: universities[2].id } },
      update: {},
      create: { name: 'BEng Computer Engineering', universityId: universities[2].id, level: 'Bachelors', duration: '4 years', intake: 'September 2024' },
    }),
    prisma.course.upsert({
      where: { name_universityId: { name: 'MSc Artificial Intelligence', universityId: universities[3].id } },
      update: {},
      create: { name: 'MSc Artificial Intelligence', universityId: universities[3].id, level: 'Masters', duration: '2 years', intake: 'February 2024' },
    }),
  ]);
  console.log(`✅ ${courses.length} courses created`);

  // Sample Commission Records
  const commissions = [
    {
      partnerId: partners[0].id, universityId: universities[0].id, courseId: courses[0].id,
      country: 'United Kingdom', tuitionFee: 18000, commissionPercent: 15, intake: 'September 2024',
    },
    {
      partnerId: partners[1].id, universityId: universities[0].id, courseId: courses[0].id,
      country: 'United Kingdom', tuitionFee: 18000, commissionPercent: 12, intake: 'September 2024',
    },
    {
      partnerId: partners[2].id, universityId: universities[0].id, courseId: courses[0].id,
      country: 'United Kingdom', tuitionFee: 18000, commissionPercent: 18, intake: 'September 2024',
    },
    {
      partnerId: partners[0].id, universityId: universities[0].id, courseId: courses[1].id,
      country: 'United Kingdom', tuitionFee: 16500, commissionPercent: 14, intake: 'January 2024',
    },
    {
      partnerId: partners[1].id, universityId: universities[1].id, courseId: courses[2].id,
      country: 'United Kingdom', tuitionFee: 22000, commissionPercent: 10, intake: 'September 2024',
    },
    {
      partnerId: partners[2].id, universityId: universities[2].id, courseId: courses[3].id,
      country: 'Canada', tuitionFee: 35000, commissionPercent: 8, intake: 'September 2024',
    },
    {
      partnerId: partners[3].id, universityId: universities[3].id, courseId: courses[4].id,
      country: 'Australia', tuitionFee: 42000, commissionPercent: 12, intake: 'February 2024',
    },
    {
      partnerId: partners[0].id, universityId: universities[4].id,
      country: 'Ireland', tuitionFee: 14000, commissionPercent: 20, intake: 'September 2024',
    },
  ];

  for (const commission of commissions) {
    await prisma.commissionRecord.upsert({
      where: {
        partnerId_universityId_courseId: {
          partnerId: commission.partnerId,
          universityId: commission.universityId,
          courseId: commission.courseId || null as unknown as string,
        },
      },
      update: { commissionPercent: commission.commissionPercent },
      create: {
        ...commission,
        commissionAmount: commission.tuitionFee * (commission.commissionPercent / 100),
        isActive: true,
      },
    });
  }
  console.log(`✅ ${commissions.length} commission records created`);

  console.log('\n🎉 Seeding complete!');
  console.log('\n📋 Login Credentials:');
  console.log('  Admin: admin@aksharvisa.com / Admin@123');
  console.log('  Consultant: consultant@aksharvisa.com / Consultant@123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
