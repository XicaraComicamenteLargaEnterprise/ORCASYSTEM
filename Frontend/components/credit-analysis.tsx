"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { TrendingUpIcon, ClockIcon, CheckCircleIcon, AlertCircleIcon, BarChart3Icon } from "lucide-react"
import axios from "axios"
import { kit } from "@/lib/wallet"

const scoreEvolutionData = [
  { month: "Jan", score: 650 },
  { month: "Feb", score: 665 },
  { month: "Mar", score: 680 },
  { month: "Apr", score: 695 },
  { month: "May", score: 710 },
  { month: "Jun", score: 725 },
]

interface CreditAnalysisProps {
  onRequestAnalysis: () => void
}

const ScoreTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background border rounded-lg p-3 shadow-lg">
        <p className="text-primary font-medium">{label}</p>
        <p className="text-foreground">{`Score: ${payload[0].value}`}</p>
      </div>
    )
  }
  return null
}

export function CreditAnalysis({ onRequestAnalysis }: CreditAnalysisProps) {
  const [analysisStatus, setAnalysisStatus] = useState<"idle" | "processing" | "completed">("completed")
  const [currentScore, setCurrentScore] = useState(1000);

  const handleRequestAnalysis = () => {
    setAnalysisStatus("idle")
    onRequestAnalysis();
  }

  useEffect(() => {
    // Fetch initial credit score data
    const fetchData = async () => {
      axios.get(`${import.meta.env.VITE_API_URL}/credit-availability/` + (await kit.getAddress()).address).then(response => {
        const status = response.data.status;
        setAnalysisStatus(status);
        setCurrentScore(response.data.credit.confidence*100);
        localStorage.setItem("credit_limit", response.data.credit.credit_limit);
      }).catch(error => {
        console.error("Error fetching credit score:", error);
        setCurrentScore(0)
      });
    }
    fetchData()
  }, []);

  const getScoreColor = (score: number) => {
    if (score >= 700) return "text-green-600"
    if (score >= 650) return "text-yellow-600"
    return "text-red-600"
  }

  const getScoreGrade = (score: number) => {
    if (score >= 720) return "Excellent"
    if (score >= 680) return "Good"
    if (score >= 640) return "Fair"
    return "Poor"
  }

  return (
    <div className="space-y-6">
      {/* Credit Score Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3Icon className="h-5 w-5" />
            Credit Analysis Dashboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className={`text-4xl font-bold ${getScoreColor(currentScore)}`}>{currentScore}</div>
              <div className="text-sm text-muted-foreground mt-1">Credit Score</div>
              <Badge variant="secondary" className="mt-2">
                {getScoreGrade(currentScore)}
              </Badge>
            </div>

            <div className="text-center">
              <div className="text-2xl font-bold text-primary">+15</div>
              <div className="text-sm text-muted-foreground mt-1">Points This Month</div>
              <div className="flex items-center justify-center mt-2 text-green-600">
                <TrendingUpIcon className="h-4 w-4 mr-1" />
                <span className="text-sm">Improving</span>
              </div>
            </div>

            <div className="text-center">
              <div className="text-2xl font-bold text-secondary">92%</div>
              <div className="text-sm text-muted-foreground mt-1">Utilization Rate</div>
              <div className="flex items-center justify-center mt-2 text-yellow-600">
                <AlertCircleIcon className="h-4 w-4 mr-1" />
                <span className="text-sm">Monitor</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Analysis Request & Status */}
      <Card>
        <CardHeader>
          <CardTitle>Credit Analysis Request</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Request New Analysis</h4>
              <p className="text-sm text-muted-foreground">
                Get detailed insights into your credit profile and improvement recommendations
              </p>
            </div>
            <Button
              onClick={handleRequestAnalysis}
              disabled={analysisStatus === "processing"}
              className="flex items-center gap-2 cursor-pointer"
            >
              {analysisStatus === "processing" ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Analyzing...
                </>
              ) : (
                <>
                  <BarChart3Icon className="h-4 w-4" />
                  Request Analysis
                </>
              )}
            </Button>
          </div>

          {/* Analysis Status */}
          <div className="border-t pt-4">
            <div className="flex items-center gap-3">
              {analysisStatus === "processing" && (
                <>
                  <ClockIcon className="h-5 w-5 text-yellow-600" />
                  <div>
                    <div className="font-medium">Analysis in Progress</div>
                    <div className="text-sm text-muted-foreground">
                      Analyzing your credit data... This may take a few minutes.
                    </div>
                  </div>
                </>
              )}

              {analysisStatus === "completed" && (
                <>
                  <CheckCircleIcon className="h-5 w-5 text-green-600" />
                  <div>
                    <div className="font-medium">Latest Analysis Complete</div>
                    <div className="text-sm text-muted-foreground">
                      Last updated: {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}
                    </div>
                  </div>
                </>
              )}

              {analysisStatus === "idle" && (
                <>
                  <AlertCircleIcon className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <div className="font-medium">No Recent Analysis</div>
                    <div className="text-sm text-muted-foreground">Request a new analysis to get updated insights</div>
                  </div>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Score Evolution Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Score Evolution</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={scoreEvolutionData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis domain={[600, 800]} />
                <Tooltip content={<ScoreTooltip />} />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="var(--primary)"
                  strokeWidth={3}
                  dot={{ fill: "var(--primary)", strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-lg font-semibold text-green-600">+75</div>
              <div className="text-sm text-muted-foreground">6-Month Improvement</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold text-primary">12.5%</div>
              <div className="text-sm text-muted-foreground">Growth Rate</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Credit Factors */}
      <Card>
        <CardHeader>
          <CardTitle>Credit Score Factors</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Payment History</span>
              <span className="text-sm text-green-600">Excellent</span>
            </div>
            <Progress value={95} className="h-2" />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Credit Utilization</span>
              <span className="text-sm text-yellow-600">High</span>
            </div>
            <Progress value={75} className="h-2" />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Credit History Length</span>
              <span className="text-sm text-green-600">Good</span>
            </div>
            <Progress value={80} className="h-2" />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Credit Mix</span>
              <span className="text-sm text-blue-600">Fair</span>
            </div>
            <Progress value={65} className="h-2" />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
