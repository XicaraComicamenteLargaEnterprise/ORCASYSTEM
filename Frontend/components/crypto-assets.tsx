"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowUpIcon, ArrowDownIcon, MoreHorizontalIcon } from "lucide-react"

const cryptoAssets = [
  {
    symbol: "BTC",
    name: "Bitcoin",
    balance: "0.5432",
    value: "$15,234.56",
    change: "+2.34%",
    changeType: "positive",
    price: "$28,045.23",
  },
  {
    symbol: "ETH",
    name: "Ethereum",
    balance: "3.2145",
    value: "$5,678.90",
    change: "+5.67%",
    changeType: "positive",
    price: "$1,765.43",
  },
  {
    symbol: "ADA",
    name: "Cardano",
    balance: "1,250.00",
    value: "$456.78",
    change: "-1.23%",
    changeType: "negative",
    price: "$0.3654",
  },
  {
    symbol: "DOT",
    name: "Polkadot",
    balance: "89.45",
    value: "$567.89",
    change: "+0.89%",
    changeType: "positive",
    price: "$6.35",
  },
  {
    symbol: "LINK",
    name: "Chainlink",
    balance: "45.67",
    value: "$234.56",
    change: "-2.45%",
    changeType: "negative",
    price: "$5.14",
  },
]

export function CryptoAssets() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your Assets</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {cryptoAssets.map((asset, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="font-bold text-primary text-sm">{asset.symbol}</span>
                </div>
                <div>
                  <div className="font-medium">{asset.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {asset.balance} {asset.symbol}
                  </div>
                </div>
              </div>

              <div className="text-right space-y-1">
                <div className="font-medium">{asset.value}</div>
                <div className="flex items-center space-x-2">
                  <Badge
                    variant={asset.changeType === "positive" ? "default" : "destructive"}
                    className={asset.changeType === "positive" ? "bg-green-100 text-green-800 hover:bg-green-100" : ""}
                  >
                    {asset.changeType === "positive" ? (
                      <ArrowUpIcon className="w-3 h-3 mr-1" />
                    ) : (
                      <ArrowDownIcon className="w-3 h-3 mr-1" />
                    )}
                    {asset.change}
                  </Badge>
                </div>
              </div>

              <div className="text-right">
                <div className="text-sm text-muted-foreground">{asset.price}</div>
                <Button variant="ghost" size="sm">
                  <MoreHorizontalIcon className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
