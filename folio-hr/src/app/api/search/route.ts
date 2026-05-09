import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { auth } from '@/lib/auth'

export async function GET(req: Request) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const query = searchParams.get('q')

    if (!query || query.length < 2) {
      return NextResponse.json({ data: { people: [], departments: [], announcements: [] } })
    }

    const [people, departments, announcements] = await Promise.all([
      db.person.findMany({
        where: {
          OR: [
            { firstName: { contains: query } },
            { lastName: { contains: query } },
            { email: { contains: query } },
            { jobTitle: { contains: query } },
          ],
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
          avatar: true,
          department: { select: { name: true } },
        },
        take: 5,
      }),
      db.department.findMany({
        where: { name: { contains: query } },
        select: { id: true, name: true, accentColor: true },
        take: 3,
      }),
      db.announcement.findMany({
        where: {
          OR: [
            { title: { contains: query } },
            { body: { contains: query } },
          ],
        },
        select: { id: true, title: true, createdAt: true },
        take: 3,
      }),
    ])

    return NextResponse.json({
      success: true,
      data: { people, departments, announcements },
    })
  } catch (error) {
    console.error('Search API Error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
