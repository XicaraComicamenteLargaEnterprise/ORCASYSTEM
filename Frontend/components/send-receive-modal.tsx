"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent } from "@/components/ui/card"
import { QrCodeIcon, CopyIcon } from "lucide-react"

interface SendReceiveModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  type: "send" | "receive"
}

export function SendReceiveModal({ open, onOpenChange, type }: SendReceiveModalProps) {
  const [amount, setAmount] = useState("")
  const [address, setAddress] = useState("")
  const [selectedAsset, setSelectedAsset] = useState("BTC")

  const walletAddress = "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa"

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(walletAddress)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{type === "send" ? "Send Cryptocurrency" : "Receive Cryptocurrency"}</DialogTitle>
        </DialogHeader>

        <Tabs value={type} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="send">Send</TabsTrigger>
            <TabsTrigger value="receive">Receive</TabsTrigger>
          </TabsList>

          <TabsContent value="send" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="asset">Select Asset</Label>
                <Select value={selectedAsset} onValueChange={setSelectedAsset}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose cryptocurrency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BTC">Bitcoin (BTC)</SelectItem>
                    <SelectItem value="ETH">Ethereum (ETH)</SelectItem>
                    <SelectItem value="ADA">Cardano (ADA)</SelectItem>
                    <SelectItem value="DOT">Polkadot (DOT)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="amount">Amount</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <div className="text-sm text-muted-foreground mt-1">Available: 2.5 {selectedAsset}</div>
              </div>

              <div>
                <Label htmlFor="address">Recipient Address</Label>
                <Input
                  id="address"
                  placeholder="Enter wallet address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <Button className="w-full" disabled={!amount || !address}>
                Send {selectedAsset}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="receive" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label>Select Asset to Receive</Label>
                <Select value={selectedAsset} onValueChange={setSelectedAsset}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose cryptocurrency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BTC">Bitcoin (BTC)</SelectItem>
                    <SelectItem value="ETH">Ethereum (ETH)</SelectItem>
                    <SelectItem value="ADA">Cardano (ADA)</SelectItem>
                    <SelectItem value="DOT">Polkadot (DOT)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Card>
                <CardContent className="p-6 text-center space-y-4">
                  <div className="flex justify-center">
                    <div className="w-32 h-32 bg-muted rounded-lg flex items-center justify-center">
                      <QrCodeIcon className="w-24 h-24 text-muted-foreground" />
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm text-muted-foreground">Your {selectedAsset} Address</Label>
                    <div className="mt-2 p-3 bg-muted rounded-md">
                      <div className="font-mono text-sm break-all">{walletAddress}</div>
                    </div>
                  </div>

                  <Button variant="outline" className="w-full bg-transparent" onClick={handleCopyAddress}>
                    <CopyIcon className="w-4 h-4 mr-2" />
                    Copy Address
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
