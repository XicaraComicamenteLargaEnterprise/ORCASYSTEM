"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { WalletIcon, SettingsIcon, LogOutIcon, UserIcon, LinkIcon } from "lucide-react"
import { WalletConnectionModal } from "./wallet-connection-modal"

export function WalletHeader() {
  const [showWalletModal, setShowWalletModal] = useState(false)
  const [isWalletConnected, setIsWalletConnected] = useState(true)
  const [connectedWallet, setConnectedWallet] = useState("MetaMask")

  const handleWalletConnect = (walletType: string) => {
    setConnectedWallet(walletType)
    setIsWalletConnected(true)
  }

  const handleWalletDisconnect = () => {
    setIsWalletConnected(false)
    setConnectedWallet("")
    localStorage.removeItem('address');
    window.location.reload()
  }

  return (
    <>
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <WalletIcon className="h-8 w-8 text-primary" />
                <h1 className="text-2xl font-bold text-foreground">ORCA Wallet</h1>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <Button variant="outline" onClick={() => setShowWalletModal(true)} className="flex items-center gap-2">
                <LinkIcon className="h-4 w-4" />
                {isWalletConnected ? (
                  <>
                    <Badge variant="secondary" className="bg-green-100 text-green-800 px-2 py-1">
                      Connected
                    </Badge>
                    <span className="hidden sm:inline">{connectedWallet}</span>
                  </>
                ) : (
                  "Connect Wallet"
                )}
              </Button>

              {isWalletConnected && (
                <div className="text-right hidden md:block">
                  <div className="text-sm text-muted-foreground">Wallet</div>
                </div>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src="/diverse-user-avatars.png" alt="User" />
                      <AvatarFallback>
                        <UserIcon className="h-5 w-5" />
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end">
                  <DropdownMenuItem>
                    <UserIcon className="mr-2 h-4 w-4" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <SettingsIcon className="mr-2 h-4 w-4" />
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <LogOutIcon className="mr-2 h-4 w-4" />
                    Disconnect
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      <WalletConnectionModal
        open={showWalletModal}
        onOpenChange={setShowWalletModal}
        onConnect={handleWalletConnect}
        onDisconnect={handleWalletDisconnect}
        isConnected={isWalletConnected}
        connectedWallet={connectedWallet}
      />
    </>
  )
}
