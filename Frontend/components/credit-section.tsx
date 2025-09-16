"use client"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CreditAnalysis } from "./credit-analysis"
import { InvoiceManagement } from "./invoice-management"
import { kit } from "@/lib/wallet"
import Axios from "axios";
import { useState, useEffect } from "react"

export function CreditSection() {
  const [creditLimit, setCreditLimit] = useState(0);

  const handleRequestAnalysis = async () => {
    Axios.post(`${import.meta.env.VITE_API_URL}/credit-availability`, {
      accountId: (await kit.getAddress()).address
    })
    .then(response => {
      console.log("Credit analysis response:", response.data);
    })
    .catch(error => {
      console.error("Error requesting credit analysis:", error);
    });
  }

  useEffect(() => {
    const storedLimit = localStorage.getItem("credit_limit");
    if (storedLimit) {
      setCreditLimit(parseFloat(storedLimit));
    }
  }, []);

  return (
    <div className="space-y-6">
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardContent className="p-6">
          <div className="flex flex-col space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">Credits & Rewards</h3>
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                Active
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex flex-col space-y-2">
                <div className="text-2xl font-bold text-primary">2,450</div>
                <div className="text-sm text-muted-foreground">Reward Points</div>
              </div>

              <div className="flex flex-col space-y-2">
                <div className="text-2xl font-bold text-secondary">${creditLimit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                <div className="text-sm text-muted-foreground">Credit Balance</div>
              </div>

              <div className="flex flex-col space-y-2">
                <div className="text-2xl font-bold text-chart-3">15%</div>
                <div className="text-sm text-muted-foreground">Cashback Rate</div>
              </div>
            </div>

            <div className="pt-4 border-t border-border/50">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Next reward tier</span>
                <span className="text-foreground font-medium">550 points to Gold</span>
              </div>
              <div className="mt-2 w-full bg-muted rounded-full h-2">
                <div className="bg-primary h-2 rounded-full" style={{ width: "78%" }}></div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="analysis" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="analysis">Credit Analysis</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
        </TabsList>

        <TabsContent value="analysis">
          <CreditAnalysis onRequestAnalysis={handleRequestAnalysis} />
        </TabsContent>

        <TabsContent value="invoices">
          <InvoiceManagement />
        </TabsContent>
      </Tabs>
    </div>
  )
}
