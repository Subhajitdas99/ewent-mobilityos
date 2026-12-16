import { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
  CardFooter,
} from "../components/ui";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Label } from "../components/ui/Label";
import { Select } from "../components/ui/Select";
import { Switch } from "../components/ui/Switch";
import { Badge } from "../components/ui/Badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/Tabs";
import {
  User,
  Shield,
  Bell,
  Database,
  Moon,
  Sun,
  Monitor,
  Palette,
  Key,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  Save,
  X,
  Check,
  Trash2,
  Plus,
} from "lucide-react";
import { cn } from "../lib/utils";
import { DemoNotice } from "../components/DemoNotice";

const languages = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
] as const;

const timezones = [
  { value: "Asia/Kolkata", label: "Asia/Kolkata (IST)" },
  { value: "Asia/Dubai", label: "Asia/Dubai (GST)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (SGT)" },
  { value: "America/New_York", label: "America/New_York (EST/EDT)" },
] as const;

const currencyOptions = [
  { value: "INR", label: "Indian Rupee (₹)" },
  { value: "USD", label: "US Dollar ($)" },
  { value: "GBP", label: "British Pound (£)" },
] as const;

const dateFormats = [
  { value: "DD/MM/YYYY", label: "DD/MM/YYYY" },
  { value: "MM/DD/YYYY", label: "MM/DD/YYYY" },
  { value: "YYYY-MM-DD", label: "YYYY-MM-DD" },
] as const;

const notificationTypes = [
  { id: "rental_started", label: "Rental Started", description: "When a new rental begins" },
  { id: "rental_ended", label: "Rental Ended", description: "When a rental is completed" },
  { id: "maintenance_due", label: "Maintenance Due", description: "When maintenance is scheduled" },
  { id: "maintenance_overdue", label: "Maintenance Overdue", description: "When maintenance is overdue" },
  { id: "payment_received", label: "Payment Received", description: "When payment is processed" },
  { id: "payment_failed", label: "Payment Failed", description: "When payment fails" },
  { id: "vehicle_returned", label: "Vehicle Returned", description: "When a vehicle is returned" },
  { id: "new_customer", label: "New Customer", description: "When a new customer registers" },
  { id: "low_battery", label: "Low Battery Alert", description: "When vehicle battery is low" },
  { id: "weekly_report", label: "Weekly Report", description: "Weekly summary email" },
] as const;

export function SettingsPage() {
  const [theme, setTheme] = useState<"dark" | "light" | "system">("dark");
  const [language, setLanguage] = useState("en");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [currency, setCurrency] = useState("INR");
  const [dateFormat, setDateFormat] = useState("DD/MM/YYYY");
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(false);
  const [notificationPrefs, setNotificationPrefs] = useState(
    notificationTypes.map(() => true)
  );
  const [saving, setSaving] = useState(false);

  const saveSettings = async () => {
    setSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setSaving(false);
  };

  return (
    <div className="section animate-in max-w-5xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your account and application preferences</p>
        </div>
        <Button variant="primary" onClick={saveSettings} loading={saving}>
          <Save className="h-4 w-4 mr-2" />
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="grid w-full grid-cols-6 bg-navy-800/50 p-1 rounded-lg">
          <TabsTrigger value="general">
            <User className="h-4 w-4 mr-2" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="security">
            <Shield className="h-4 w-4 mr-2" />
            Security
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="h-4 w-4 mr-2" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="appearance">
            <Monitor className="h-4 w-4 mr-2" />
            Appearance
          </TabsTrigger>
          <TabsTrigger value="preferences">
            <Palette className="h-4 w-4 mr-2" />
            Preferences
          </TabsTrigger>
          <TabsTrigger value="integrations">
            <Database className="h-4 w-4 mr-2" />
            Integrations
          </TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="general">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>Your profile details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="form-field">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input id="firstName" defaultValue="Aarav" />
                </div>
                <div className="form-field">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input id="lastName" defaultValue="Mehta" />
                </div>
                <div className="form-field">
                  <Label htmlFor="email">Email Address</Label>
                  <Input id="email" type="email" defaultValue="demo.manager@example.com" />
                </div>
                <div className="form-field">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" type="tel" defaultValue="+91 90000 00001" />
                </div>
                <div className="form-field">
                  <Label htmlFor="jobTitle">Job Title</Label>
                  <Input id="jobTitle" defaultValue="Fleet Operations Manager" />
                </div>
                <div className="form-field">
                  <Label htmlFor="department">Department</Label>
                  <Select id="department" defaultValue="operations">
                    <option value="operations">Operations</option>
                    <option value="management">Management</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="customer-service">Customer Service</option>
                    <option value="finance">Finance</option>
                  </Select>
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="primary"><Save className="h-4 w-4 mr-2" />Save Profile</Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Company Information</CardTitle>
                <CardDescription>Your organization details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="form-field">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input id="companyName" defaultValue="EWENT MobilityOS — Independent Prototype" />
                </div>
                <div className="form-field">
                  <Label htmlFor="companyAddress">Address</Label>
                  <Input id="companyAddress" defaultValue="Synthetic Demo Location, Salt Lake Sector V (not an E-Went office), Kolkata, West Bengal" />
                </div>
                <div className="form-field">
                  <Label htmlFor="vatNumber">GSTIN (Fictional Demo)</Label>
                  <Input id="vatNumber" defaultValue="DEMOGST0000000Z5" />
                </div>
                <div className="form-field">
                  <Label htmlFor="website">Website</Label>
                  <Input id="website" type="url" defaultValue="https://ewent-mobility.example" />
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="primary"><Save className="h-4 w-4 mr-2" />Save Company</Button>
              </CardFooter>
            </Card>
          </div>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Password</CardTitle>
                <CardDescription>Change your password</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="form-field">
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <Input id="currentPassword" type="password" placeholder="••••••••" />
                </div>
                <div className="form-field">
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input id="newPassword" type="password" placeholder="••••••••" />
                  <p className="form-hint">Must be at least 8 characters with uppercase, lowercase, number, and special character</p>
                </div>
                <div className="form-field">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input id="confirmPassword" type="password" placeholder="••••••••" />
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="primary"><Key className="h-4 w-4 mr-2" />Update Password</Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Two-Factor Authentication</CardTitle>
                <CardDescription>Add an extra layer of security</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium text-navy-50">Authenticator App</h4>
                    <p className="text-sm text-navy-400">Use Google Authenticator, Authy, or similar</p>
                  </div>
                  <Button variant="secondary" onClick={() => {}}>
                    <Shield className="h-4 w-4 mr-2" />
                    Enable 2FA
                  </Button>
                </div>
                <div className="p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                  <p className="text-sm text-navy-300">Two-factor authentication is not enabled.</p>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Active Sessions</CardTitle>
                <CardDescription>Manage your active login sessions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-accent-500 flex items-center justify-center font-medium text-navy-950">AM</div>
                      <div>
                        <p className="font-medium text-navy-50">Current Session</p>
                        <p className="text-sm text-navy-400">Chrome on Windows • Kolkata, India (synthetic demo)</p>
                      </div>
                    </div>
                    <span className="badge badge-success badge-sm">Active Now</span>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center font-medium text-white">AM</div>
                      <div>
                        <p className="font-medium text-navy-50">Mobile App</p>
                        <p className="text-sm text-navy-400">iOS • New Town, Kolkata (synthetic demo)</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-300">
                      <Trash2 className="h-4 w-4 mr-1" />
                      Revoke
                    </Button>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-emerald-500 flex items-center justify-center font-medium text-white">AM</div>
                      <div>
                        <p className="font-medium text-navy-50">Tablet</p>
                        <p className="text-sm text-navy-400">iPadOS • Salt Lake Sector V, Kolkata (synthetic demo)</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-300">
                      <Trash2 className="h-4 w-4 mr-1" />
                      Revoke
                    </Button>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="secondary" className="w-full">
                  <X className="h-4 w-4 mr-2" />
                  Revoke All Other Sessions
                </Button>
              </CardFooter>
            </Card>
          </div>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Notification Channels</CardTitle>
                <CardDescription>Choose how you want to receive notifications</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                  <div className="flex items-center gap-4">
                    <Mail className="h-5 w-5 text-navy-400" />
                    <div>
                      <p className="font-medium text-navy-50">Email Notifications</p>
                      <p className="text-sm text-navy-400">Receive notifications via email</p>
                    </div>
                  </div>
                  <Switch _checked={emailNotifications} onCheckedChange={setEmailNotifications} />
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                  <div className="flex items-center gap-4">
                    <Phone className="h-5 w-5 text-navy-400" />
                    <div>
                      <p className="font-medium text-navy-50">Push Notifications</p>
                      <p className="text-sm text-navy-400">Receive notifications on your devices</p>
                    </div>
                  </div>
                  <Switch _checked={pushNotifications} onCheckedChange={setPushNotifications} />
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                  <div className="flex items-center gap-4">
                    <Mail className="h-5 w-5 text-navy-400" />
                    <div>
                      <p className="font-medium text-navy-50">SMS Notifications</p>
                      <p className="text-sm text-navy-400">Receive critical alerts via SMS</p>
                    </div>
                  </div>
                  <Switch _checked={smsNotifications} onCheckedChange={setSmsNotifications} />
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Notification Types</CardTitle>
                <CardDescription>Choose which events trigger notifications</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {notificationTypes.map((type, index) => (
                  <div key={type.id} className="flex items-center justify-between p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                    <div className="flex items-center gap-4">
                      <Bell className="h-5 w-5 text-navy-400" />
                      <div>
                        <p className="font-medium text-navy-50">{type.label}</p>
                        <p className="text-sm text-navy-400">{type.description}</p>
                      </div>
                    </div>
                    <Switch
                      _checked={notificationPrefs[index]}
                      onCheckedChange={(checked) => {
                        const newPrefs = [...notificationPrefs];
                        newPrefs[index] = checked;
                        setNotificationPrefs(newPrefs);
                      }}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Appearance Tab */}
        <TabsContent value="appearance">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Theme</CardTitle>
                <CardDescription>Choose your preferred color theme</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { value: "light", label: "Light", icon: Sun, desc: "Bright and clean" },
                    { value: "dark", label: "Dark", icon: Moon, desc: "Easy on the eyes" },
                    { value: "system", label: "System", icon: Monitor, desc: "Follow OS setting" },
                  ].map((themeOption) => (
                    <button
                      key={themeOption.value}
                      onClick={() => setTheme(themeOption.value as "dark" | "light" | "system")}
                      className={cn(
                        "relative p-6 rounded-xl border-2 transition-all",
                        theme === themeOption.value
                          ? "border-accent-500 bg-accent-500/10"
                          : "border-navy-700 hover:border-navy-600"
                      )}
                    >
                      <themeOption.icon className={cn("h-8 w-8 mx-auto mb-3", theme === themeOption.value ? "text-accent-500" : "text-navy-400")} />
                      <p className="font-medium text-navy-50">{themeOption.label}</p>
                      <p className="text-xs text-navy-400 mt-1">{themeOption.desc}</p>
                      {theme === themeOption.value && (
                        <div className="absolute top-2 right-2 h-5 w-5 rounded-full bg-accent-500 flex items-center justify-center">
                          <Check className="h-3 w-3 text-navy-950" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Density</CardTitle>
                <CardDescription>Adjust the spacing and compactness</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  {["comfortable", "compact", "spacious"].map((density) => (
                    <button
                      key={density}
                      className={cn(
                        "relative p-6 rounded-xl border-2 transition-all",
                        density === "comfortable"
                          ? "border-accent-500 bg-accent-500/10"
                          : "border-navy-700 hover:border-navy-600"
                      )}
                    >
                      <p className="font-medium text-navy-50 capitalize">{density}</p>
                      <p className="text-xs text-navy-400 mt-1">
                        {density === "comfortable" && "Default spacing"}
                        {density === "compact" && "Reduced padding"}
                        {density === "spacious" && "Extra breathing room"}
                      </p>
                      {density === "comfortable" && (
                        <div className="absolute top-2 right-2 h-5 w-5 rounded-full bg-accent-500 flex items-center justify-center">
                          <Check className="h-3 w-3 text-navy-950" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Preferences Tab */}
        <TabsContent value="preferences">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Language & Region</CardTitle>
                <CardDescription>Set your preferred language and regional settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="form-field">
                  <Label htmlFor="language">Language</Label>
                  <Select id="language" value={language} onValueChange={setLanguage}>
                    {languages.map((lang) => (
                      <option key={lang.value} value={lang.value}>{lang.label}</option>
                    ))}
                  </Select>
                </div>
                <div className="form-field">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select id="timezone" value={timezone} onValueChange={setTimezone}>
                    {timezones.map((tz) => (
                      <option key={tz.value} value={tz.value}>{tz.label}</option>
                    ))}
                  </Select>
                </div>
                <div className="form-field">
                  <Label htmlFor="currency">Currency</Label>
                  <Select id="currency" value={currency} onValueChange={setCurrency}>
                    {currencyOptions.map((curr) => (
                      <option key={curr.value} value={curr.value}>{curr.label}</option>
                    ))}
                  </Select>
                </div>
                <div className="form-field">
                  <Label htmlFor="dateFormat">Date Format</Label>
                  <Select id="dateFormat" value={dateFormat} onValueChange={setDateFormat}>
                    {dateFormats.map((fmt) => (
                      <option key={fmt.value} value={fmt.value}>{fmt.label}</option>
                    ))}
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Default Views</CardTitle>
                <CardDescription>Set your preferred default views</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="form-field">
                  <Label htmlFor="defaultView">Default Dashboard View</Label>
                  <Select id="defaultView" defaultValue="overview">
                    <option value="overview">Overview</option>
                    <option value="fleet">Fleet Focus</option>
                    <option value="revenue">Revenue Focus</option>
                    <option value="operations">Operations</option>
                  </Select>
                </div>
                <div className="form-field">
                  <Label htmlFor="defaultPageSize">Items Per Page</Label>
                  <Select id="defaultPageSize" defaultValue="25">
                    <option value="10">10</option>
                    <option value="25">25</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                  </Select>
                </div>
                <div className="form-field">
                  <Label htmlFor="autoRefresh">Auto Refresh Interval</Label>
                  <Select id="autoRefresh" defaultValue="30">
                    <option value="off">Off</option>
                    <option value="15">15 seconds</option>
                    <option value="30">30 seconds</option>
                    <option value="60">1 minute</option>
                    <option value="300">5 minutes</option>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Integrations Tab */}
        <TabsContent value="integrations">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Connected Services</CardTitle>
                <CardDescription>Manage third-party integrations</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                      <Database className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                      <p className="font-medium text-navy-50">PostgreSQL Database</p>
                      <p className="text-sm text-navy-400">Primary data store • Connected</p>
                    </div>
                  </div>
                  <Badge variant="success">Connected</Badge>
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                      <Mail className="h-5 w-5 text-amber-500" />
                    </div>
                    <div>
                      <p className="font-medium text-navy-50">SendGrid Email</p>
                      <p className="text-sm text-navy-400">Transactional emails • Not configured</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm">Configure</Button>
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                      <MapPin className="h-5 w-5 text-emerald-500" />
                    </div>
                    <div>
                      <p className="font-medium text-navy-50">Mapbox Maps</p>
                      <p className="text-sm text-navy-400">Vehicle tracking • Not configured</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm">Configure</Button>
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                      <CreditCard className="h-5 w-5 text-purple-500" />
                    </div>
                    <div>
                      <p className="font-medium text-navy-50">Stripe Payments</p>
                      <p className="text-sm text-navy-400">Payment processing • Not configured</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm">Configure</Button>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>API Access</CardTitle>
                <CardDescription>Manage API keys for external integrations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between mb-6">
                  <p className="text-sm text-navy-400">API keys allow external applications to access your data securely.</p>
                  <Button variant="primary">
                    <Plus className="h-4 w-4 mr-2" />
                    Generate New Key
                  </Button>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                    <div>
                      <p className="font-medium text-navy-50">Fleet Management API</p>
                      <p className="text-sm text-navy-400 font-mono">demo_key_********************</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="success">Active</Badge>
                      <Button variant="ghost" size="icon" className="text-red-400 hover:text-red-300">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-navy-800/50 border border-navy-700">
                    <div>
                      <p className="font-medium text-navy-50">Analytics Export API</p>
                      <p className="text-sm text-navy-400 font-mono">demo_key_********************</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="success">Active</Badge>
                      <Button variant="ghost" size="icon" className="text-red-400 hover:text-red-300">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <DemoNotice showPricingNotice />
    </div>
  );
}