"use client"

import { useEffect, useState } from "react"
import { WalletDashboard } from "@/components/wallet-dashboard"
import { AuthForm } from "@/components/auth-form"
import { getAccount, WalletContext } from "@/lib/wallet"
import axios from "axios"


export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [address, setAddress] = useState<null | string>(null)
  
  useEffect(() => {
    const address = localStorage.getItem("address")
    if (address != undefined && address != null && address != '') {
      setAddress(address)
      setIsAuthenticated(true)
    }
  }, [])
  const handleLogin = (email: string, password: string) => {
    console.log("Login attempt:", email)
    setIsAuthenticated(true)
  }

  const handleRegister = (email: string, password: string, confirmPassword: string) => {
    console.log("Registration attempt:", email)
    setIsAuthenticated(true)
  }

  
  if (!isAuthenticated) {
    return <AuthForm onLogin={handleLogin} onRegister={handleRegister} setAddress={(a) => {
      setAddress(a);
      localStorage.setItem("address", a);
      setIsAuthenticated(true);
      axios.post(`${import.meta.env.VITE_API_URL}/register-wallet`, { address: a })
        .then(response => {
          console.log("Wallet registered:", response.data);
        })
        .catch(error => {
          console.error("Error registering wallet:", error);
        });
    }}/>
  }

  return (
    <WalletContext.Provider value={{ carlos: "do complexo", address: address}}>
      <main className="min-h-screen bg-background">
        <WalletDashboard />
        </main>
    </WalletContext.Provider>
      
  )
}
