"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowUpIcon, ArrowDownIcon, RefreshCwIcon } from "lucide-react"

const transactions = [
  {
    id: "1",
    type: "send",
    asset: "BTC",
    amount: "-0.0234",
    value: "-$658.90",
    address: "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa",
    timestamp: "2024-01-15 14:30",
    status: "completed",
  },
  {
    id: "2",
    type: "receive",
    asset: "ETH",
    amount: "+1.2345",
    value: "+$2,178.90",
    address: "0x742d35Cc6634C0532925a3b8D4C0532925a3b8D4",
    timestamp: "2024-01-15 12:15",
    status: "completed",
  },
  {
    id: "3",
    type: "swap",
    asset: "ADA → DOT",
    amount: "500 → 15.67",
    value: "$182.50",
    address: "Internal Swap",
    timestamp: "2024-01-14 16:45",
    status: "completed",
  },
  {
    id: "4",
    type: "send",
    asset: "LINK",
    amount: "-25.00",
    value: "-$128.50",
    address: "0x8ba1f109551bD432803012645Hac136c22C501",
    timestamp: "2024-01-14 09:20",
    status: "pending",
  },
  {
    id: "5",
    type: "receive",
    asset: "BTC",
    amount: "+0.1567",
    value: "+$4,392.10",
    address: "1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2",
    timestamp: "2024-01-13 18:30",
    status: "completed",
  },
]

export function TransactionHistory() {
  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "send":
        return <ArrowUpIcon className="w-4 h-4 text-destructive" />
      case "receive":
        return <ArrowDownIcon className="w-4 h-4 text-green-600" />
      case "swap":
        return <RefreshCwIcon className="w-4 h-4 text-primary" />
      default:
        return <ArrowUpIcon className="w-4 h-4" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Completed</Badge>
      case "pending":
        return <Badge variant="secondary">Pending</Badge>
      case "failed":
        return <Badge variant="destructive">Failed</Badge>
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transaction History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {transactions.map((transaction) => (
            <div
              key={transaction.id}
              className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                  {getTransactionIcon(transaction.type)}
                </div>
                <div>
                  <div className="font-medium capitalize">
                    {transaction.type} {transaction.asset}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {transaction.address.length > 20
                      ? `${transaction.address.slice(0, 10)}...${transaction.address.slice(-10)}`
                      : transaction.address}
                  </div>
                </div>
              </div>

              <div className="text-right space-y-1">
                <div className="font-medium">{transaction.amount}</div>
                <div className="text-sm text-muted-foreground">{transaction.value}</div>
              </div>

              <div className="text-right space-y-1">
                <div className="text-sm text-muted-foreground">{transaction.timestamp}</div>
                {getStatusBadge(transaction.status)}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
