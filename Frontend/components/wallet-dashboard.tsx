"use client"

import { useContext, useEffect, useRef, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { WalletHeader } from "./wallet-header"
import { PortfolioChart } from "./portfolio-chart"
import { SendReceiveModal } from "./send-receive-modal"
import { TransactionHistory } from "./transaction-history"
import { CryptoAssets } from "./crypto-assets"
import { CreditSection } from "./credit-section"
import { ArrowUpIcon, ArrowDownIcon, TrendingUpIcon, TrendingDownIcon, EyeIcon, EyeOffIcon } from "lucide-react"
import { convertCurrencies, get24hChangeInUSDC, getAccount, kit, WalletContext } from "@/lib/wallet"
import { WalletNetwork } from "@creit.tech/stellar-wallets-kit"
import { add } from "date-fns"

const formatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',

  // These options can be used to round to whole numbers.
  trailingZeroDisplay: 'stripIfInteger'   // This is probably what most people
                                          // want. It will only stop printing
                                          // the fraction when the input
                                          // amount is a round number (int)
                                          // already. If that's not what you
                                          // need, have a look at the options
                                          // below.
  //minimumFractionDigits: 0, // This suffices for whole numbers, but will
                              // print 2500.10 as $2,500.1
  //maximumFractionDigits: 0, // Causes 2500.99 to be printed as $2,501
});
 
export function WalletDashboard() {
  const walletC =  useContext(WalletContext)
  console.log(walletC.address)
  const initialized = useRef(false);
  const [saldo, setSaldo] = useState(0);
  const [dayChange, setDayChange] = useState(0);
  useEffect(() => {
    if (initialized.current) {
      console.log("ja foi")
      return; 
    }
      console.log("indo")

    initialized.current = true
    const address = localStorage.getItem("address")
    if (address != undefined && address != null) {
      (async () => {
        console.warn("dasdsa ^")
        const saldoOutput = await convertCurrencies(address);
        console.log(saldoOutput)
        setSaldo(saldoOutput)

        const dayChangeOutput = await get24hChangeInUSDC(address);
        console.log(dayChangeOutput)
        setDayChange(dayChangeOutput)
      })()
    }
  }, [])
  const [showSendReceive, setShowSendReceive] = useState(false)
  const [modalType, setModalType] = useState<"send" | "receive">("send")
  const [showBalance, setShowBalance] = useState(true)

  

  const handleSend = () => {
    setModalType("send")
    setShowSendReceive(true)
  }

  const handleReceive = () => {
    setModalType("receive")
    setShowSendReceive(true)
  }

  const toggleBalanceVisibility = () => {
    setShowBalance(!showBalance)
  }

  

  return (
    <div className="min-h-screen bg-background">
      <WalletHeader />

      <div className="container mx-auto px-4 py-6 space-y-6">
        {/* Portfolio Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Balance</CardTitle>
              <div className="flex items-center gap-2">
                <TrendingUpIcon className="h-4 w-4 text-primary" />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={toggleBalanceVisibility}
                  className="h-6 w-6 p-0 hover:bg-muted"
                >
                  {showBalance ? <EyeIcon className="h-3 w-3" /> : <EyeOffIcon className="h-3 w-3" />}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{showBalance ? `${formatter.format(saldo)}` : `••••••••`}</div>
              <div className="flex items-center text-sm text-green-600">
                <ArrowUpIcon className="h-3 w-3 mr-1" />
                {showBalance ? "+2.5% from yesterday" : "••••••••••••••"}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">24h Change</CardTitle>
              <TrendingDownIcon className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{showBalance ? `${formatter.format(dayChange)}` : "••••••••"}</div>
              <div className="flex items-center text-sm text-destructive">
                <ArrowDownIcon className="h-3 w-3 mr-1" />
                {showBalance ? "-0.63% from yesterday" : "••••••••••••••"}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Button onClick={handleSend} className="flex items-center gap-2">
                <ArrowUpIcon className="h-4 w-4" />
                Send
              </Button>
              <Button onClick={handleReceive} variant="outline" className="flex items-center gap-2 bg-transparent">
                <ArrowDownIcon className="h-4 w-4" />
                Receive
              </Button>
              <Button variant="outline">Buy Crypto</Button>
              <Button variant="outline">Swap</Button>
            </div>
          </CardContent>
        </Card>

        {/* Other Features Tabs */}
        <Tabs defaultValue="portfolio" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
            <TabsTrigger value="assets">Assets</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          <TabsContent value="portfolio" className="space-y-4">
            <PortfolioChart />
          </TabsContent>

          <TabsContent value="assets" className="space-y-4">
            <CryptoAssets />
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <TransactionHistory />
          </TabsContent>
        </Tabs>

        {/* Credit Section - Main Focus */}
        <Card className="border-2 border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-xl text-primary">Credit Analysis - Main Dashboard</CardTitle>
            <p className="text-sm text-muted-foreground">Comprehensive credit management and analysis tools</p>
          </CardHeader>
          <CardContent>
            <CreditSection />
          </CardContent>
        </Card>
      </div>

      <SendReceiveModal open={showSendReceive} onOpenChange={setShowSendReceive} type={modalType} />
    </div>
  )
}
