'use client'

import { ThemeProvider } from "./theme-provider"

function Provireds({children}: {children: React.ReactNode}) {
  return (
    <>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        {children}
    </ThemeProvider>
    </>
    
  )
}
export default Provireds