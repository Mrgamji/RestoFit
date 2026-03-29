import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, Upload, Building2, User, CreditCard, MapPin, FileText, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

type Step = 1 | 2 | 3 | 4 | 5;

const stepLabels = [
  "Business Info",
  "Owner KYC",
  "Bank Details",
  "Location",
  "Documents",
];

const stepIcons = [Building2, User, CreditCard, MapPin, FileText];

const nigerianBanks = [
  "Access Bank", "Citibank", "Ecobank", "Fidelity Bank", "First Bank",
  "First City Monument Bank (FCMB)", "Globus Bank", "Guaranty Trust Bank (GTBank)",
  "Heritage Bank", "Jaiz Bank", "Keystone Bank", "Kuda Bank", "Opay",
  "Palmpay", "Polaris Bank", "Providus Bank", "Stanbic IBTC Bank",
  "Standard Chartered Bank", "Sterling Bank", "SunTrust Bank",
  "Titan Trust Bank", "Union Bank", "United Bank for Africa (UBA)",
  "Unity Bank", "VFD Microfinance Bank", "Wema Bank", "Zenith Bank",
];

const nigerianStates = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue",
  "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu",
  "FCT Abuja", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina",
  "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo",
  "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
];

const businessTypes = [
  "Sole Proprietorship", "Limited Liability Company (LLC)", "Partnership",
  "Cooperative", "Not Registered (Informal)",
];

const cuisineOptions = [
  "Nigerian", "Fast Food", "Continental", "Chinese", "Pizza", "Grills & BBQ",
  "Seafood", "Pastries & Bakery", "Local Swallow", "Shawarma & Wraps", "Other",
];

interface FormData {
  // Step 1: Business
  business_name: string;
  business_type: string;
  cac_number: string;
  tin_number: string;
  cuisine_type: string;
  description: string;
  opening_time: string;
  closing_time: string;
  // Step 2: Owner KYC
  owner_full_name: string;
  owner_phone: string;
  owner_alt_phone: string;
  owner_email: string;
  bvn: string;
  nin: string;
  date_of_birth: string;
  gender: string;
  // Step 3: Bank
  bank_name: string;
  account_number: string;
  account_name: string;
  // Step 4: Location
  state: string;
  lga: string;
  address: string;
  landmark: string;
  lat: string;
  lng: string;
  // Step 5: Documents (file names only in this mock)
  cac_doc: string;
  food_license: string;
  owner_id: string;
  utility_bill: string;
  restaurant_photo: string;
}

const initialForm: FormData = {
  business_name: "", business_type: "", cac_number: "", tin_number: "",
  cuisine_type: "", description: "", opening_time: "08:00", closing_time: "22:00",
  owner_full_name: "", owner_phone: "", owner_alt_phone: "", owner_email: "",
  bvn: "", nin: "", date_of_birth: "", gender: "",
  bank_name: "", account_number: "", account_name: "",
  state: "FCT Abuja", lga: "", address: "", landmark: "", lat: "", lng: "",
  cac_doc: "", food_license: "", owner_id: "", utility_bill: "", restaurant_photo: "",
};

const InputField = ({
  label, required, hint, children,
}: {
  label: string; required?: boolean; hint?: string; children: React.ReactNode;
}) => (
  <div>
    <label className="text-xs font-medium text-foreground flex items-center gap-1">
      {label}
      {required && <span className="text-destructive">*</span>}
    </label>
    {hint && <p className="text-[10px] text-muted-foreground mb-1">{hint}</p>}
    {children}
  </div>
);

const inputClass = "w-full p-2.5 text-sm rounded-lg bg-muted border-0 focus:outline-none focus:ring-2 focus:ring-primary/30";
const selectClass = `${inputClass} appearance-none`;

const RestaurantOnboarding = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormData>(initialForm);
  const [loading, setLoading] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const set = (field: keyof FormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const setFile = (field: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setForm((prev) => ({ ...prev, [field]: file.name }));
  };

  const validateStep = (): boolean => {
    switch (step) {
      case 1:
        if (!form.business_name || !form.business_type || !form.cuisine_type) {
          toast({ title: "Please fill all required fields", variant: "destructive" });
          return false;
        }
        if (form.business_type !== "Not Registered (Informal)" && !form.cac_number) {
          toast({ title: "CAC Registration Number is required for registered businesses", variant: "destructive" });
          return false;
        }
        return true;
      case 2:
        if (!form.owner_full_name || !form.owner_phone || !form.owner_email || !form.bvn || !form.date_of_birth) {
          toast({ title: "Please fill all required fields", variant: "destructive" });
          return false;
        }
        if (form.bvn.length !== 11) {
          toast({ title: "BVN must be 11 digits", variant: "destructive" });
          return false;
        }
        if (form.nin && form.nin.length !== 11) {
          toast({ title: "NIN must be 11 digits", variant: "destructive" });
          return false;
        }
        return true;
      case 3:
        if (!form.bank_name || !form.account_number || !form.account_name) {
          toast({ title: "Please fill all bank details", variant: "destructive" });
          return false;
        }
        if (form.account_number.length !== 10) {
          toast({ title: "Account number must be 10 digits", variant: "destructive" });
          return false;
        }
        return true;
      case 4:
        if (!form.state || !form.address) {
          toast({ title: "Please provide your restaurant address", variant: "destructive" });
          return false;
        }
        return true;
      case 5:
        if (!form.owner_id) {
          toast({ title: "Government-issued ID is required", variant: "destructive" });
          return false;
        }
        if (!agreed) {
          toast({ title: "Please accept the terms and conditions", variant: "destructive" });
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (!validateStep()) return;
    if (step < 5) setStep((step + 1) as Step);
  };

  const handleBack = () => {
    if (step > 1) setStep((step - 1) as Step);
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setLoading(true);

    try {
      const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";
      const token = localStorage.getItem("restofit_token");

      const res = await fetch(`${API_BASE}/api/restaurant/kyc`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");

      toast({ title: "🎉 KYC Application Submitted!" });
      navigate("/restaurant-kyc-status");
    } catch (err: any) {
      toast({ title: "Submission failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b sticky top-0 z-50">
        <div className="container flex items-center gap-3 h-14">
          <button onClick={() => (step > 1 ? handleBack() : navigate(-1))} className="p-2 rounded-lg hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-sm font-bold text-foreground">Restaurant Onboarding</h1>
            <p className="text-[10px] text-muted-foreground">Step {step} of 5 — {stepLabels[step - 1]}</p>
          </div>
        </div>
      </header>

      {/* Progress */}
      <div className="container pt-4">
        <div className="flex gap-1.5 mb-1">
          {[1, 2, 3, 4, 5].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors ${
                s <= step ? "bg-primary" : "bg-muted"
              }`}
            />
          ))}
        </div>
        <div className="flex justify-between mt-2 mb-5">
          {stepLabels.map((label, i) => {
            const Icon = stepIcons[i];
            const isActive = i + 1 === step;
            const isDone = i + 1 < step;
            return (
              <div key={label} className="flex flex-col items-center gap-0.5">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ${
                    isDone
                      ? "bg-primary text-primary-foreground"
                      : isActive
                      ? "bg-primary/10 text-primary border border-primary"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                </div>
                <span className={`text-[8px] ${isActive ? "text-primary font-medium" : "text-muted-foreground"}`}>
                  {label.split(" ")[0]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="container pb-24 space-y-4">
        {/* Step 1: Business Info */}
        {step === 1 && (
          <div className="space-y-3 animate-fade-in">
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 flex gap-2">
              <AlertCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <p className="text-[11px] text-foreground">
                Provide accurate business details. CAC-registered businesses are verified faster and build more customer trust.
              </p>
            </div>

            <InputField label="Restaurant / Business Name" required>
              <input value={form.business_name} onChange={set("business_name")} className={inputClass} placeholder="e.g. Mama Put Kitchen" />
            </InputField>

            <InputField label="Business Type" required>
              <select value={form.business_type} onChange={set("business_type")} className={selectClass}>
                <option value="">Select business type</option>
                {businessTypes.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </InputField>

            {form.business_type && form.business_type !== "Not Registered (Informal)" && (
              <>
                <InputField label="CAC Registration Number" required hint="e.g. RC1234567 or BN1234567">
                  <input value={form.cac_number} onChange={set("cac_number")} className={inputClass} placeholder="RC/BN number" />
                </InputField>
                <InputField label="Tax Identification Number (TIN)" hint="Optional but recommended">
                  <input value={form.tin_number} onChange={set("tin_number")} className={inputClass} placeholder="e.g. 12345678-0001" />
                </InputField>
              </>
            )}

            <InputField label="Cuisine Type" required>
              <select value={form.cuisine_type} onChange={set("cuisine_type")} className={selectClass}>
                <option value="">Select cuisine</option>
                {cuisineOptions.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </InputField>

            <InputField label="About Your Restaurant" hint="Brief description for customers">
              <textarea value={form.description} onChange={set("description")} className={`${inputClass} h-20 resize-none`} placeholder="Tell customers what makes your food special..." />
            </InputField>

            <div className="grid grid-cols-2 gap-3">
              <InputField label="Opening Time">
                <input type="time" value={form.opening_time} onChange={set("opening_time")} className={inputClass} />
              </InputField>
              <InputField label="Closing Time">
                <input type="time" value={form.closing_time} onChange={set("closing_time")} className={inputClass} />
              </InputField>
            </div>
          </div>
        )}

        {/* Step 2: Owner KYC */}
        {step === 2 && (
          <div className="space-y-3 animate-fade-in">
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 flex gap-2">
              <AlertCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <p className="text-[11px] text-foreground">
                Your BVN is used for identity verification only. We do not have access to your bank accounts through BVN.
              </p>
            </div>

            <InputField label="Full Legal Name" required hint="As it appears on your government ID">
              <input value={form.owner_full_name} onChange={set("owner_full_name")} className={inputClass} placeholder="Full name" />
            </InputField>

            <InputField label="Phone Number" required>
              <input type="tel" value={form.owner_phone} onChange={set("owner_phone")} className={inputClass} placeholder="08012345678" />
            </InputField>

            <InputField label="Alternative Phone Number" hint="Optional">
              <input type="tel" value={form.owner_alt_phone} onChange={set("owner_alt_phone")} className={inputClass} placeholder="08098765432" />
            </InputField>

            <InputField label="Email Address" required>
              <input type="email" value={form.owner_email} onChange={set("owner_email")} className={inputClass} placeholder="you@example.com" />
            </InputField>

            <InputField label="Bank Verification Number (BVN)" required hint="11-digit BVN for identity verification">
              <input
                value={form.bvn}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "").slice(0, 11);
                  setForm((prev) => ({ ...prev, bvn: val }));
                }}
                className={inputClass}
                placeholder="22123456789"
                inputMode="numeric"
              />
              <p className="text-[10px] text-muted-foreground mt-0.5">{form.bvn.length}/11 digits</p>
            </InputField>

            <InputField label="National Identification Number (NIN)" hint="Optional but speeds up verification">
              <input
                value={form.nin}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "").slice(0, 11);
                  setForm((prev) => ({ ...prev, nin: val }));
                }}
                className={inputClass}
                placeholder="12345678901"
                inputMode="numeric"
              />
            </InputField>

            <InputField label="Date of Birth" required>
              <input type="date" value={form.date_of_birth} onChange={set("date_of_birth")} className={inputClass} />
            </InputField>

            <InputField label="Gender">
              <select value={form.gender} onChange={set("gender")} className={selectClass}>
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Prefer not to say</option>
              </select>
            </InputField>
          </div>
        )}

        {/* Step 3: Bank Details */}
        {step === 3 && (
          <div className="space-y-3 animate-fade-in">
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 flex gap-2">
              <AlertCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <p className="text-[11px] text-foreground">
                This is where your earnings will be sent. Ensure the account name matches your business or personal name.
              </p>
            </div>

            <InputField label="Bank Name" required>
              <select value={form.bank_name} onChange={set("bank_name")} className={selectClass}>
                <option value="">Select bank</option>
                {nigerianBanks.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </InputField>

            <InputField label="Account Number" required hint="10-digit NUBAN account number">
              <input
                value={form.account_number}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                  setForm((prev) => ({ ...prev, account_number: val }));
                }}
                className={inputClass}
                placeholder="0123456789"
                inputMode="numeric"
              />
              <p className="text-[10px] text-muted-foreground mt-0.5">{form.account_number.length}/10 digits</p>
            </InputField>

            <InputField label="Account Name" required hint="Name on the bank account">
              <input value={form.account_name} onChange={set("account_name")} className={inputClass} placeholder="Account holder name" />
            </InputField>
          </div>
        )}

        {/* Step 4: Location */}
        {step === 4 && (
          <div className="space-y-3 animate-fade-in">
            <InputField label="State" required>
              <select value={form.state} onChange={set("state")} className={selectClass}>
                {nigerianStates.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </InputField>

            <InputField label="LGA / Area" hint="Local Government Area">
              <input value={form.lga} onChange={set("lga")} className={inputClass} placeholder="e.g. Wuse, Garki, Maitama" />
            </InputField>

            <InputField label="Full Address" required hint="Include street number and name">
              <textarea value={form.address} onChange={set("address")} className={`${inputClass} h-16 resize-none`} placeholder="e.g. No 15, Aminu Kano Crescent" />
            </InputField>

            <InputField label="Landmark" hint="Nearby landmark for easy navigation">
              <input value={form.landmark} onChange={set("landmark")} className={inputClass} placeholder="e.g. Opposite GTBank, beside Total filling station" />
            </InputField>

            <div className="grid grid-cols-2 gap-3">
              <InputField label="Latitude" hint="Optional — admin can set later">
                <input value={form.lat} onChange={set("lat")} className={`${inputClass} font-mono`} placeholder="9.0765" />
              </InputField>
              <InputField label="Longitude" hint="Optional — admin can set later">
                <input value={form.lng} onChange={set("lng")} className={`${inputClass} font-mono`} placeholder="7.4898" />
              </InputField>
            </div>
            <p className="text-[10px] text-muted-foreground">
              💡 Tip: Open Google Maps, long-press your restaurant location, and copy the coordinates.
            </p>
          </div>
        )}

        {/* Step 5: Documents */}
        {step === 5 && (
          <div className="space-y-3 animate-fade-in">
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 flex gap-2">
              <AlertCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <p className="text-[11px] text-foreground">
                Upload clear photos or scans. Accepted formats: JPG, PNG, PDF. Max 5MB per file.
              </p>
            </div>

            {form.business_type && form.business_type !== "Not Registered (Informal)" && (
              <InputField label="CAC Certificate" hint="Certificate of incorporation or business name registration">
                <label className="flex items-center gap-2 p-3 rounded-lg bg-muted cursor-pointer hover:bg-muted/80 transition-colors">
                  <Upload className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">{form.cac_doc || "Upload CAC certificate"}</span>
                  <input type="file" accept="image/*,.pdf" className="hidden" onChange={setFile("cac_doc")} />
                </label>
              </InputField>
            )}

            <InputField label="Food Handling / NAFDAC License" hint="If available">
              <label className="flex items-center gap-2 p-3 rounded-lg bg-muted cursor-pointer hover:bg-muted/80 transition-colors">
                <Upload className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">{form.food_license || "Upload food license"}</span>
                <input type="file" accept="image/*,.pdf" className="hidden" onChange={setFile("food_license")} />
              </label>
            </InputField>

            <InputField label="Government-Issued ID" required hint="NIN slip, Voter's card, International passport, or Driver's license">
              <label className="flex items-center gap-2 p-3 rounded-lg bg-muted cursor-pointer hover:bg-muted/80 transition-colors">
                <Upload className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">{form.owner_id || "Upload ID document"}</span>
                <input type="file" accept="image/*,.pdf" className="hidden" onChange={setFile("owner_id")} />
              </label>
            </InputField>

            <InputField label="Utility Bill / Proof of Address" hint="Recent electricity bill, water bill, or waste bill">
              <label className="flex items-center gap-2 p-3 rounded-lg bg-muted cursor-pointer hover:bg-muted/80 transition-colors">
                <Upload className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">{form.utility_bill || "Upload utility bill"}</span>
                <input type="file" accept="image/*,.pdf" className="hidden" onChange={setFile("utility_bill")} />
              </label>
            </InputField>

            <InputField label="Restaurant Photo" hint="Front view of your restaurant or food display">
              <label className="flex items-center gap-2 p-3 rounded-lg bg-muted cursor-pointer hover:bg-muted/80 transition-colors">
                <Upload className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">{form.restaurant_photo || "Upload restaurant photo"}</span>
                <input type="file" accept="image/*" className="hidden" onChange={setFile("restaurant_photo")} />
              </label>
            </InputField>

            {/* Terms */}
            <label className="flex items-start gap-3 mt-4 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-border text-primary focus:ring-primary"
              />
              <span className="text-xs text-muted-foreground">
                I confirm that all information provided is accurate. I agree to Restofit's{" "}
                <span className="text-primary font-medium">Terms of Service</span> and{" "}
                <span className="text-primary font-medium">Partner Agreement</span>, including the commission structure and payout terms.
              </span>
            </label>
          </div>
        )}
      </div>

      {/* Bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-4 z-40">
        <div className="container flex gap-3">
          {step > 1 && (
            <button
              onClick={handleBack}
              className="flex-1 py-3 border rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              Back
            </button>
          )}
          {step < 5 ? (
            <button
              onClick={handleNext}
              className="flex-1 py-3 bg-primary text-primary-foreground rounded-lg font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5"
            >
              Continue <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={loading || !agreed}
              className="flex-1 py-3 bg-primary text-primary-foreground rounded-lg font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Submitting…
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" /> Submit Application
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default RestaurantOnboarding;
