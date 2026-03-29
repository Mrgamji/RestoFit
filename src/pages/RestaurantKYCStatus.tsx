import { ArrowLeft, Clock, CheckCircle2, XCircle, AlertCircle, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";

const RestaurantKYCStatus = () => {
  const navigate = useNavigate();

  // In production, fetch from API. Mock: "pending_review"
  const status = "pending_review" as "pending_review" | "approved" | "rejected" | "more_info";

  const statusConfig = {
    pending_review: {
      icon: Clock,
      color: "text-warning",
      bg: "bg-warning/10",
      title: "Application Under Review",
      message: "Our team is reviewing your application. This typically takes 24-48 hours. We'll notify you via email and SMS once verified.",
    },
    approved: {
      icon: CheckCircle2,
      color: "text-success",
      bg: "bg-success/10",
      title: "Congratulations! You're Approved 🎉",
      message: "Your restaurant has been verified. You can now set up your menu and start receiving orders.",
    },
    rejected: {
      icon: XCircle,
      color: "text-destructive",
      bg: "bg-destructive/10",
      title: "Application Not Approved",
      message: "Unfortunately, your application was not approved. Please review the feedback below and resubmit.",
    },
    more_info: {
      icon: AlertCircle,
      color: "text-secondary",
      bg: "bg-secondary/10",
      title: "Additional Information Required",
      message: "We need some additional documents or corrections to your application. See details below.",
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b">
        <div className="container flex items-center gap-3 h-14">
          <button onClick={() => navigate("/")} className="p-2 rounded-lg hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-sm font-bold text-foreground">Application Status</h1>
        </div>
      </header>

      <div className="container py-8 max-w-md mx-auto text-center">
        <div className={`w-20 h-20 rounded-full ${config.bg} flex items-center justify-center mx-auto mb-4`}>
          <Icon className={`w-10 h-10 ${config.color}`} />
        </div>
        <h2 className="text-lg font-bold text-foreground">{config.title}</h2>
        <p className="text-sm text-muted-foreground mt-2">{config.message}</p>

        {/* Timeline */}
        <div className="mt-8 text-left">
          <h3 className="text-xs font-bold text-foreground mb-3 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Application Timeline
          </h3>
          <div className="space-y-3">
            {[
              { label: "Application Submitted", time: "Today, 2:30 PM", done: true },
              { label: "Documents Verification", time: "In progress", done: false },
              { label: "Business Verification", time: "Pending", done: false },
              { label: "Account Activation", time: "Pending", done: false },
            ].map((item, i) => (
              <div key={i} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className={`w-3 h-3 rounded-full ${item.done ? "bg-primary" : "bg-muted"}`} />
                  {i < 3 && <div className={`w-0.5 flex-1 ${item.done ? "bg-primary" : "bg-muted"}`} />}
                </div>
                <div className="pb-3">
                  <p className={`text-xs font-medium ${item.done ? "text-foreground" : "text-muted-foreground"}`}>
                    {item.label}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{item.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 space-y-3">
          {status === "approved" && (
            <button
              onClick={() => navigate("/restaurant-dashboard")}
              className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-semibold text-sm"
            >
              Go to Dashboard
            </button>
          )}
          {status === "rejected" && (
            <button
              onClick={() => navigate("/restaurant-onboarding")}
              className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-semibold text-sm"
            >
              Resubmit Application
            </button>
          )}
          <button
            onClick={() => navigate("/")}
            className="w-full py-3 border rounded-lg text-sm font-medium text-foreground hover:bg-muted"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
};

export default RestaurantKYCStatus;
