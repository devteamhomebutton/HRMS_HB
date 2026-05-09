import { db } from './src/lib/db'

async function checkPerson() {
  const people = await db.person.findMany({
    where: {
      OR: [
        { firstName: { contains: 'Mohammed' } },
        { lastName: { contains: 'Sinan' } }
      ]
    },
    include: { department: true }
  })
  console.log(JSON.stringify(people, null, 2))
}

checkPerson()
