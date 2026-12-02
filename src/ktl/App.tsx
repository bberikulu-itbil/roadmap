import { createContext, useContext } from 'react'
import type { Me } from './lib/api'
export const Ctx = createContext<{ me: Me; refreshBadge: () => void }>(null!)
export const useMe = () => useContext(Ctx)
export const isApprover = (me: Me) => me.role === 'deputy' || me.role === 'admin' || me.role === 'class_teacher'
export const canAddUsers = (me: Me) => me.role !== 'student'
