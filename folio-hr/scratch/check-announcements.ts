import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const count = await prisma.announcement.count()
  console.log(`Announcement count: ${count}`)
  if (count === 0) {
    console.log('No announcements found. Creating a test one...')
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } })
    if (admin) {
      await prisma.announcement.create({
        data: {
          title: 'Welcome to Folio HR!',
          body: 'We have successfully integrated the new notification system. Stay tuned for more updates!',
          createdById: admin.id
        }
      })
      console.log('Test announcement created.')
    } else {
        console.log('No admin user found to create test announcement.')
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
