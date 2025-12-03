"use client"

import { NextUIProvider } from "@nextui-org/react"
import { GlobalProvider } from "./GlobalProvider"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NextUIProvider>
      <GlobalProvider>
        {children}
      </GlobalProvider>
    </NextUIProvider>
  )
}