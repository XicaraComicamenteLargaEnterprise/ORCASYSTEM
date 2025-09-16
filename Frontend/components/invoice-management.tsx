"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FileTextIcon,
  DollarSignIcon,
  CalendarIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowRightIcon,
} from "lucide-react"

interface Invoice {
  month: string
  year: number
  totalUsed: number
  usages: {
    category: string
    amount: number
    transactions: number
  }[]
  status: "open" | "closed"
  dueDate: string
  totalAmount: number
}

const invoiceData: Invoice[] = [
  {
    month: "December",
    year: 2024,
    totalUsed: 1250.75,
    usages: [
      { category: "Trading Fees", amount: 450.25, transactions: 23 },
      { category: "Credit Analysis", amount: 299.99, transactions: 3 },
      { category: "Premium Features", amount: 500.51, transactions: 1 },
    ],
    status: "open",
    dueDate: "2025-01-15",
    totalAmount: 1250.75,
  },
  {
    month: "November",
    year: 2024,
    totalUsed: 890.5,
    usages: [
      { category: "Trading Fees", amount: 320.25, transactions: 18 },
      { category: "Credit Analysis", amount: 299.99, transactions: 2 },
      { category: "Premium Features", amount: 270.26, transactions: 1 },
    ],
    status: "closed",
    dueDate: "2024-12-15",
    totalAmount: 890.5,
  },
  {
    month: "October",
    year: 2024,
    totalUsed: 1150.25,
    usages: [
      { category: "Trading Fees", amount: 580.75, transactions: 31 },
      { category: "Credit Analysis", amount: 299.99, transactions: 4 },
      { category: "Premium Features", amount: 269.51, transactions: 1 },
    ],
    status: "closed",
    dueDate: "2024-11-15",
    totalAmount: 1150.25,
  },
]

export function InvoiceManagement() {
  const [currentInvoiceIndex, setCurrentInvoiceIndex] = useState(0)
  const [isAdvancingInvoice, setIsAdvancingInvoice] = useState(false)

  const currentInvoice = invoiceData[currentInvoiceIndex]

  const handlePrevious = () => {
    setCurrentInvoiceIndex((prev) => (prev > 0 ? prev - 1 : invoiceData.length - 1))
  }

  const handleNext = () => {
    setCurrentInvoiceIndex((prev) => (prev < invoiceData.length - 1 ? prev + 1 : 0))
  }

  const handleAdvanceInvoice = () => {
    if (currentInvoice.status === "open") {
      setIsAdvancingInvoice(true)
      // Simulate invoice advancing process
      setTimeout(() => {
        // Update invoice status (in real app, this would be an API call)
        invoiceData[currentInvoiceIndex].status = "closed"
        setIsAdvancingInvoice(false)
        // Advance to next month (create new invoice)
        const nextMonth = new Date()
        nextMonth.setMonth(nextMonth.getMonth() + 1)
        const newInvoice: Invoice = {
          month: nextMonth.toLocaleString("default", { month: "long" }),
          year: nextMonth.getFullYear(),
          totalUsed: 0,
          usages: [],
          status: "open",
          dueDate: new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 15).toISOString().split("T")[0],
          totalAmount: 0,
        }
        invoiceData.unshift(newInvoice)
        setCurrentInvoiceIndex(0)
      }, 2000)
    }
  }

  return (
    <div className="space-y-6">
      {/* Invoice Navigation */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileTextIcon className="h-5 w-5" />
              Monthly Invoices
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handlePrevious}>
                <ChevronLeftIcon className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium px-3">
                {currentInvoiceIndex + 1} of {invoiceData.length}
              </span>
              <Button variant="outline" size="sm" onClick={handleNext}>
                <ChevronRightIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Current Invoice Details */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl">
                {currentInvoice.month} {currentInvoice.year}
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Due: {new Date(currentInvoice.dueDate).toLocaleDateString()}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge
                variant={currentInvoice.status === "open" ? "destructive" : "secondary"}
                className={currentInvoice.status === "open" ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"}
              >
                {currentInvoice.status === "open" ? (
                  <>
                    <XCircleIcon className="h-3 w-3 mr-1" />
                    Open
                  </>
                ) : (
                  <>
                    <CheckCircleIcon className="h-3 w-3 mr-1" />
                    Closed
                  </>
                )}
              </Badge>
              {currentInvoice.status === "open" && (
                <Button
                  onClick={handleAdvanceInvoice}
                  disabled={isAdvancingInvoice}
                  className="flex items-center gap-2"
                >
                  {isAdvancingInvoice ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Advancing...
                    </>
                  ) : (
                    <>
                      <ArrowRightIcon className="h-4 w-4" />
                      Advance Invoice
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Invoice Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <div className="text-2xl font-bold text-primary">${currentInvoice.totalAmount.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Total Amount</div>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <div className="text-2xl font-bold text-secondary">
                {currentInvoice.usages.reduce((sum, usage) => sum + usage.transactions, 0)}
              </div>
              <div className="text-sm text-muted-foreground">Total Transactions</div>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <div className="text-2xl font-bold text-chart-3">{currentInvoice.usages.length}</div>
              <div className="text-sm text-muted-foreground">Service Categories</div>
            </div>
          </div>

          {/* Usage Breakdown */}
          <div>
            <h4 className="font-semibold mb-4 flex items-center gap-2">
              <DollarSignIcon className="h-4 w-4" />
              Usage Breakdown
            </h4>
            <div className="space-y-4">
              {currentInvoice.usages.map((usage, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-medium">{usage.category}</div>
                    <div className="font-bold">${usage.amount.toFixed(2)}</div>
                  </div>
                  <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                    <span>{usage.transactions} transactions</span>
                    <span>{((usage.amount / currentInvoice.totalAmount) * 100).toFixed(1)}% of total</span>
                  </div>
                  <Progress value={(usage.amount / currentInvoice.totalAmount) * 100} className="h-2" />
                </div>
              ))}
            </div>
          </div>

          {/* Invoice Actions */}
          {currentInvoice.status === "closed" && (
            <div className="flex gap-2 pt-4 border-t">
              <Button variant="outline" className="flex items-center gap-2 bg-transparent">
                <FileTextIcon className="h-4 w-4" />
                Download PDF
              </Button>
              <Button variant="outline" className="flex items-center gap-2 bg-transparent">
                <CalendarIcon className="h-4 w-4" />
                View Details
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Monthly Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Invoices Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {invoiceData.slice(0, 3).map((invoice, index) => (
              <div
                key={index}
                className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                  index === currentInvoiceIndex ? "bg-primary/10 border-primary" : "hover:bg-muted/50"
                }`}
                onClick={() => setCurrentInvoiceIndex(index)}
              >
                <div className="flex items-center gap-3">
                  <div className="text-sm font-medium">
                    {invoice.month} {invoice.year}
                  </div>
                  <Badge
                    variant={invoice.status === "open" ? "destructive" : "secondary"}
                    className={invoice.status === "open" ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"}
                  >
                    {invoice.status}
                  </Badge>
                </div>
                <div className="text-sm font-medium">${invoice.totalAmount.toFixed(2)}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
