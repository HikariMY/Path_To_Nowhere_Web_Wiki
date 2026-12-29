import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type Theme = 'original' | 'duck'

interface ThemeContextType {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextType>({ theme: 'original', setTheme: () => {} })

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem('theme') as Theme) || 'original'
  })

  useEffect(() => {
    const html = document.documentElement
    if (theme === 'duck') {
      html.classList.add('theme-duck')
    } else {
      html.classList.remove('theme-duck')
    }
    localStorage.setItem('theme', theme)
  }, [theme])

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
