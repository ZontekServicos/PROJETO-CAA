/** "Hoje", "Ontem" or "6 de dezembro" (with the year when it is not this year). */
export function dayLabel(date: Date, now: Date = new Date()): string {
  const startOfDay = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000)
  if (days === 0) return "Hoje"
  if (days === 1) return "Ontem"
  return date.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  })
}

/** "09:32" */
export const timeLabel = (date: Date): string =>
  date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
