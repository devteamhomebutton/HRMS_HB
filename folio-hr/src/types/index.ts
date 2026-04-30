// src/types/index.ts

export type Role = 'ADMIN' | 'HR' | 'MANAGER' | 'EMPLOYEE'

export type PersonStatus = 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE'

export type AttendanceType = 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'WFH' | 'HOLIDAY' | 'WEEKEND'

export type OnboardingStatus = 'IN_PROGRESS' | 'COMPLETED' | 'PAUSED'

export type TaskCategory = 'DOCUMENTS' | 'EQUIPMENT' | 'INTROS' | 'OTHER'

export type TaskPhase = 'PRE_JOINING' | 'DAY_1' | 'WEEK_1' | 'MONTH_1'

export type FieldType = 'TEXT' | 'NUMBER' | 'DATE' | 'SELECT' | 'BOOLEAN'

export type FieldVisibility = 'ALL' | 'HR_ONLY' | 'MANAGER_ONLY'

export type HolidayType = 'NATIONAL' | 'OPTIONAL'

export interface User {
  id: string
  email: string
  role: Role
  personId: string | null
  createdAt: Date
  updatedAt: Date
}

export interface Department {
  id: string
  name: string
  accentColor: string
  headId: string | null
  createdAt: Date
}

export interface Person {
  id: string
  employeeId: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  avatar: string | null
  dateOfBirth: Date | null
  dateOfJoining: Date
  departmentId: string
  department?: Department
  managerId: string | null
  manager?: Person | null
  reports?: Person[]
  jobTitle: string
  status: PersonStatus
  userId: string | null
  user?: User | null
  createdAt: Date
  updatedAt: Date
}

export interface CustomField {
  id: string
  name: string
  type: FieldType
  required: boolean
  visibility: FieldVisibility
  departmentId: string | null
  options: string[]
  order: number
  createdAt: Date
}

export interface CustomFieldValue {
  id: string
  personId: string
  fieldId: string
  field?: CustomField
  value: string
}

export interface OnboardingTaskTemplate {
  title: string
  category: TaskCategory
  required: boolean
  phase: TaskPhase
  order: number
}

export interface OnboardingTemplate {
  id: string
  name: string
  departmentId: string | null
  department?: Department | null
  tasks: OnboardingTaskTemplate[]
  createdAt: Date
  updatedAt: Date
}

export interface OnboardingTask {
  id: string
  recordId: string
  title: string
  category: TaskCategory
  required: boolean
  dueDate: Date | null
  assignedToId: string | null
  assignedTo?: Person | null
  completedAt: Date | null
  completedById: string | null
  completedBy?: Person | null
  phase: TaskPhase
  order: number
}

export interface OnboardingRecord {
  id: string
  personId: string
  person?: Person
  templateId: string
  template?: OnboardingTemplate
  startDate: Date
  status: OnboardingStatus
  tasks?: OnboardingTask[]
  createdAt: Date
  updatedAt: Date
}

export interface TimeEntry {
  id: string
  attendanceRecordId: string
  checkIn: Date
  checkOut: Date | null
  duration: number | null
  lat: number | null
  lng: number | null
  ipAddress: string | null
  createdAt: Date
}

export interface AttendanceRecord {
  id: string
  personId: string
  person?: Person
  date: Date
  checkIn: Date | null
  checkOut: Date | null
  type: AttendanceType
  lat: number | null
  lng: number | null
  ipAddress: string | null
  hoursLogged: number | null
  notes: string | null
  markedBy: string | null
  timeEntries?: TimeEntry[]
  createdAt: Date
  updatedAt: Date
}

export interface Shift {
  id: string
  name: string
  startTime: string
  endTime: string
  gracePeriodMinutes: number
  workDays: number[]
  isDefault: boolean
  createdAt: Date
}

export interface Holiday {
  id: string
  name: string
  date: Date
  type: HolidayType
  year: number
  createdAt: Date
}

export interface Announcement {
  id: string
  title: string
  body: string
  createdAt: Date
  createdById: string
  createdBy?: User
}

// API Response types
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> {
  success: boolean
  data: T[]
  meta: {
    page: number
    perPage: number
    total: number
  }
}

// Form types
export interface PersonFormData {
  firstName: string
  lastName: string
  email: string
  phone?: string
  dateOfBirth?: string
  dateOfJoining: string
  departmentId: string
  managerId?: string
  jobTitle: string
  role: Role
}

export interface LoginFormData {
  email: string
  password: string
}

export interface CheckInData {
  lat?: number
  lng?: number
}

// Session type extension
export interface SessionUser {
  id: string
  email: string
  role: Role
  personId: string | null
  name?: string | null
  image?: string | null
}
