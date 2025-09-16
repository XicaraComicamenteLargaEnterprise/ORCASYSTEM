"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ISupportedWallet } from "@creit.tech/stellar-wallets-kit"
import { kit } from "@/lib/wallet"

interface AuthFormProps {
  onLogin: (email: string, password: string) => void
  onRegister: (email: string, password: string, confirmPassword: string) => void
  setAddress : (address: string) => void
}
async function AAAAA(setAddress: (address: string) => void) {  
  
  await kit.openModal({
    onWalletSelected: async (option: ISupportedWallet) => {
      kit.setWallet(option.id);
      const { address } = await kit.getAddress();
      setAddress(address)
    }
  });
  
}

export function AuthForm({ onLogin, onRegister, setAddress }: AuthFormProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loginData, setLoginData] = useState({ email: "", password: "" })
  const [registerData, setRegisterData] = useState({ email: "", password: "", confirmPassword: "" })

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    onLogin(loginData.email, loginData.password)
  }

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault()
    if (registerData.password !== registerData.confirmPassword) {
      alert("Passwords don't match")
      return
    }
    onRegister(registerData.email, registerData.password, registerData.confirmPassword)
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">ORCA Wallet</CardTitle>
          <p className="text-muted-foreground">Secure your digital assets</p>
        </CardHeader>
        <CardContent>
          <Button className="w-full"  onClick={() => AAAAA(setAddress)}>
            Login
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
