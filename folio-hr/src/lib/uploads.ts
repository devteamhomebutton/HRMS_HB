import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? './public/uploads'

export async function saveFile(
  buffer: Buffer,
  originalFilename: string,
  subfolder = 'general'
): Promise<string> {
  const dir = path.join(UPLOAD_DIR, subfolder)
  await mkdir(dir, { recursive: true })

  const ext = path.extname(originalFilename)
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`
  const filepath = path.join(dir, filename)

  await writeFile(filepath, buffer)

  // Return the public URL path
  return `/uploads/${subfolder}/${filename}`
}

export async function saveAvatar(buffer: Buffer, personId: string): Promise<string> {
  return saveFile(buffer, `${personId}-avatar.jpg`, 'avatars')
}

// S3-ready abstraction: swap this function to use @aws-sdk/client-s3 for production
export async function getFileUrl(relativePath: string): Promise<string> {
  return relativePath
}
