export function cn(...classes) {
  return classes.filter(Boolean).join(' ')
}

export function titleCase(value = '') {
  return value
    .split(/[\s-]/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}
