"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { WalletIcon, CheckCircleIcon, AlertCircleIcon } from "lucide-react"

interface WalletConnectionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConnect: (walletType: string) => void
  onDisconnect: () => void
  isConnected: boolean
  connectedWallet?: string
}

const walletOptions = [
  { name: "MetaMask", icon: "🦊", status: "available" },
  { name: "WalletConnect", icon: "🔗", status: "available" },
  { name: "Coinbase Wallet", icon: "🔵", status: "available" },
  { name: "Trust Wallet", icon: "🛡️", status: "available" },
]

export function WalletConnectionModal({
  open,
  onOpenChange,
  onConnect,
  onDisconnect,
  isConnected,
  connectedWallet,
}: WalletConnectionModalProps) {
  const [connecting, setConnecting] = useState<string | null>(null)

  const handleConnect = async (walletType: string) => {
    setConnecting(walletType)
    // Simulate connection delay
    setTimeout(() => {
      onConnect(walletType)
      setConnecting(null)
      onOpenChange(false)
    }, 1500)
  }

  const handleDisconnect = () => {
    onDisconnect()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WalletIcon className="h-5 w-5" />
            {isConnected ? "Wallet Connected" : "Connect Wallet"}
          </DialogTitle>
        </DialogHeader>

        {isConnected ? (
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{connectedWallet}</CardTitle>
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    <CheckCircleIcon className="h-3 w-3 mr-1" />
                    Connected
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="text-sm text-muted-foreground">Wallet Address</div>
                  <div className="font-mono text-sm bg-muted p-2 rounded">0x1234...5678</div>
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleDisconnect} className="flex-1 bg-transparent">
                Disconnect
              </Button>
              <Button onClick={() => onOpenChange(false)} className="flex-1">
                Close
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">Choose a wallet to connect to your account</div>

            <div className="space-y-2">
              {walletOptions.map((wallet) => (
                <Card
                  key={wallet.name}
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => handleConnect(wallet.name)}
                >
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{wallet.icon}</span>
                      <div>
                        <div className="font-medium">{wallet.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {connecting === wallet.name ? "Connecting..." : "Available"}
                        </div>
                      </div>
                    </div>
                    {connecting === wallet.name ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                    ) : (
                      <AlertCircleIcon className="h-4 w-4 text-muted-foreground" />
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
