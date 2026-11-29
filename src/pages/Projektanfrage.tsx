import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { 
  ArrowLeft,
  ArrowRight,
  User,
  Building2,
  FileText,
  Upload,
  CheckCircle,
  X,
  File
} from "lucide-react";

import { attachmentTotalBytes, attachmentsWithinFormLimit, projectFieldSteps, projectResponseAccepted, validateProjectRequest, type ProjectValidationErrors, type ProjectValidationField } from "@/lib/project-request-validation";

const steps = [
  { id: 1, name: "Kontaktdaten", icon: User },
  { id: 2, name: "Projektrahmen", icon: Building2 },
  { id: 3, name: "Anforderungen", icon: FileText },
  { id: 4, name: "Unterlagen", icon: Upload },
  { id: 5, name: "Absenden", icon: CheckCircle },
];

const roomTypes = [
  { id: "boardroom", label: "Boardroom / Vorstandsraum" },
  { id: "konferenz", label: "Konferenzraum" },
  { id: "schulung", label: "Schulungsraum" },
  { id: "huddle", label: "Huddle Space / Besprechungsecke" },
  { id: "hybrid", label: "Hybrid-Arbeitsbereich" },
  { id: "other", label: "Sonstiges" },
];

const platforms = [
  { id: "teams", label: "Microsoft Teams" },
  { id: "zoom", label: "Zoom" },
  { id: "webex", label: "Cisco Webex" },
  { id: "meet", label: "Google Meet" },
  { id: "unsure", label: "Noch nicht festgelegt" },
  { id: "other", label: "Andere Plattform" },
];

const requirements = [
  { id: "video", label: "Videokonferenz-System" },
  { id: "display", label: "Großformat-Display / LED-Wall" },
  { id: "audio", label: "Professionelle Audioanlage" },
  { id: "steuerung", label: "Mediensteuerung" },
  { id: "akustik", label: "Akustikoptimierung" },
  { id: "beleuchtung", label: "Lichtsteuerung" },
  { id: "aufnahme", label: "Aufnahme / Streaming" },
  { id: "booking", label: "Raumbuchungssystem" },
];

const Projektanfrage = () => {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errors, setErrors] = useState<ProjectValidationErrors>({});
  const [focusField, setFocusField] = useState<ProjectValidationField | null>(null);
  const [submitError, setSubmitError] = useState("");
  const submittingRef = useRef(false);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const [formData, setFormData] = useState({
    // Step 1: Kontaktdaten
    company: "",
    contactName: "",
    email: "",
    phone: "",
    // Step 2: Projektrahmen
    roomType: "",
    roomCount: "",
    timeline: "",
    budget: "",
    platform: "",
    // Step 3: Anforderungen
    existingSetup: "",
    requirements: [] as string[],
    additionalInfo: "",
    // Step 5: Absenden
    dsgvo: false,
    callback: false,
  });

  useEffect(() => {
    if (!focusField) return;
    const input = document.getElementById(focusField === "roomType" ? "room-type-boardroom" : focusField);
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ block: "center", behavior: "instant" });
    setFocusField(null);
  }, [currentStep, focusField]);

  const clearFieldError = (name: string) => {
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setSubmitError("");
  };

  const validate = (step?: number) => {
    const nextErrors = validateProjectRequest(formData, step);
    setErrors(nextErrors);
    const first = (Object.keys(nextErrors) as ProjectValidationField[])[0];
    if (!first) return true;
    setCurrentStep(projectFieldSteps[first]);
    setFocusField(first);
    return false;
  };

  const fieldError = (field: ProjectValidationField) => errors[field] ? (
    <p id={`${field}-error`} className="text-sm text-destructive" role="alert">{errors[field]}</p>
  ) : null;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    clearFieldError(e.target.name);
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleRadioChange = (name: string, value: string) => {
    clearFieldError(name);
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCheckboxChange = (name: string, checked: boolean) => {
    clearFieldError(name);
    setFormData((prev) => ({
      ...prev,
      [name]: checked,
    }));
  };

  const handleRequirementToggle = (reqId: string) => {
    setFormData((prev) => ({
      ...prev,
      requirements: prev.requirements.includes(reqId)
        ? prev.requirements.filter((r) => r !== reqId)
        : [...prev.requirements, reqId],
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      if (!attachmentsWithinFormLimit([...files, ...newFiles])) {
        setFileError("Die neu ausgewählten Dateien wurden nicht hinzugefügt: Das Formularlimit beträgt 25 MB insgesamt (25.000.000 Bytes). Ihre bisherige Auswahl bleibt erhalten. Entfernen Sie Dateien oder wählen Sie kleinere Unterlagen aus.");
      } else {
        setFiles((prev) => [...prev, ...newFiles]);
        setFileError("");
      }
      e.target.value = "";
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setFileError("");
    setSubmitError("");
  };

  const nextStep = () => {
    if (currentStep < 5 && validate(currentStep)) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        if (typeof result !== "string" || !/^data:[^,]*;base64,/.test(result)) {
          reject(new Error("ATTACHMENT_READ_FAILED"));
          return;
        }
        const content = result.slice(result.indexOf(",") + 1);
        if (!content) { reject(new Error("ATTACHMENT_READ_FAILED")); return; }
        resolve(content);
      };
      reader.onerror = () => reject(new Error("ATTACHMENT_READ_FAILED"));
      reader.onabort = () => reject(new Error("ATTACHMENT_READ_FAILED"));
      try { reader.readAsDataURL(file); }
      catch { reject(new Error("ATTACHMENT_READ_FAILED")); }
    });
  };

  const handleSubmit = async () => {
    if (submittingRef.current || !validate()) return;
    if (!attachmentsWithinFormLimit(files)) {
      setFileError("Das Formularlimit beträgt 25 MB insgesamt (25.000.000 Bytes). Entfernen Sie Dateien, bevor Sie die Anfrage senden. Es wurde nichts gesendet.");
      setCurrentStep(4);
      return;
    }
    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError("");
    
    try {
      // Convert files to base64 attachments
      const attachments = [];
      for (const file of files) {
        const base64 = await fileToBase64(file);
        attachments.push({ filename: file.name, content: base64 });
      }

      const { data, error } = await supabase.functions.invoke("send-contact-email", {
        body: {
          type: "project",
          name: formData.contactName.trim(),
          email: formData.email.trim(),
          phone: formData.phone,
          company: formData.company.trim(),
          roomType: roomTypes.find(r => r.id === formData.roomType)?.label || formData.roomType,
          roomCount: formData.roomCount,
          timeline: formData.timeline,
          budget: formData.budget,
          platform: platforms.find(p => p.id === formData.platform)?.label || formData.platform,
          existingSetup: formData.existingSetup,
          requirements: formData.requirements.map(r => requirements.find(req => req.id === r)?.label || r),
          additionalInfo: `${formData.additionalInfo}${formData.additionalInfo ? "\n\n" : ""}Rückruf zur Terminvereinbarung: ${formData.callback ? "Ja" : "Nein"}.`,
          attachments,
        },
      });

      if (error) throw error;
      if (!projectResponseAccepted(data)) throw new Error("Anfrage wurde nicht bestätigt.");

      setIsSubmitted(true);
      toast({
        title: "Anfrage erfolgreich gesendet!",
        description: "Vielen Dank! Wir melden uns innerhalb von 24 Stunden bei Ihnen.",
      });
    } catch (error) {
      const attachmentFailed = error instanceof Error && error.message === "ATTACHMENT_READ_FAILED";
      const description = attachmentFailed
        ? "Ein ausgewählter Anhang konnte nicht gelesen werden. Es wurde nichts gesendet. Ihre Dateien und Eingaben bleiben erhalten. Bitte wählen Sie den Anhang erneut aus."
        : "Ihre Anfrage konnte nicht gesendet werden. Ihre Eingaben bleiben erhalten. Bitte versuchen Sie es erneut.";
      setSubmitError(description);
      toast({
        title: attachmentFailed ? "Anhang konnte nicht gelesen werden" : "Fehler beim Senden",
        description,
        variant: "destructive",
      });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const progress = (currentStep / 5) * 100;

  if (isSubmitted) {
    return (
      <Layout>
        <section className="py-20 lg:py-28 min-h-[80vh] flex items-center">
          <div className="section-container">
            <div className="max-w-2xl mx-auto text-center">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-8">
                <CheckCircle className="h-10 w-10 text-primary" />
              </div>
              <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
                Vielen Dank für Ihre Anfrage!
              </h1>
               <p className="text-lg text-muted-foreground mb-8">
                 Ihre Projektanfrage ist bei uns eingegangen. Wir werden uns innerhalb 
                 von 24 Stunden bei Ihnen melden, um die nächsten Schritte zu besprechen.
               </p>

              <Card className="bg-card border-border text-left mb-8">
                <CardHeader>
                  <CardTitle className="text-lg">Zusammenfassung</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Firma:</span>
                    <span className="font-medium">{formData.company}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Ansprechpartner:</span>
                    <span className="font-medium">{formData.contactName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Raumtyp:</span>
                    <span className="font-medium">
                      {roomTypes.find((r) => r.id === formData.roomType)?.label}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Anzahl Räume:</span>
                    <span className="font-medium">{formData.roomCount || "Nicht angegeben"}</span>
                  </div>
                  {files.length > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Hochgeladene Dateien:</span>
                      <span className="font-medium">{files.length} Datei(en)</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Button asChild>
                <Link to="/">Zurück zur Startseite</Link>
              </Button>
            </div>
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOHead
        title="Projektanfrage – Medientechnik-Projekt starten"
        description="Starten Sie Ihr Medientechnik-Projekt: Anfrage für Fachplanung, Ausschreibung und Beratung in 5 Schritten. Kostenlose Erstberatung durch unseren AV-Consultant."
        keywords="Projektanfrage Medientechnik, AV-Fachplanung anfragen, Konferenzraum Beratung, Ausschreibung Videokonferenz"
        canonical="/projektanfrage"
      />
      {/* Hero Section */}
      <section className="py-12 lg:py-16 bg-gradient-to-b from-primary/5 to-background">
        <div className="section-container">
          <div className="max-w-3xl mx-auto text-center">
            <Badge variant="outline" className="mb-4">
              Projektanfrage
            </Badge>
            <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
              Starten Sie Ihr Projekt
            </h1>
            <p className="text-muted-foreground">
              In nur 5 Schritten zu Ihrer individuellen Anfrage – unverbindlich und kostenfrei.
            </p>
          </div>
        </div>
      </section>

      {/* Progress */}
      <section className="py-6 bg-card border-y border-border sticky top-16 lg:top-20 z-40">
        <div className="section-container">
          <div className="max-w-3xl mx-auto">
            <Progress value={progress} className="h-2 mb-4" />
            <div className="hidden sm:flex justify-between">
              {steps.map((step) => (
                <div
                  key={step.id}
                  className={`flex items-center gap-2 text-xs ${
                    currentStep >= step.id ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  <step.icon className="h-4 w-4" />
                  <span className={currentStep === step.id ? "font-medium" : ""}>
                    {step.name}
                  </span>
                </div>
              ))}
            </div>
            <div className="sm:hidden text-center text-sm text-muted-foreground">
              Schritt {currentStep} von 5: {steps[currentStep - 1].name}
            </div>
          </div>
        </div>
      </section>

      {/* Form */}
      <section className="py-12 lg:py-16">
        <div className="section-container">
          <form className="max-w-2xl mx-auto" noValidate onSubmit={(event) => {
            event.preventDefault();
            if (currentStep < 5) nextStep();
            else void handleSubmit();
          }}>
            {/* Step 1: Kontaktdaten */}
            {currentStep === 1 && (
              <Card className="animate-fade-in">
                <CardHeader>
                  <CardTitle>Kontaktdaten</CardTitle>
                   <CardDescription>
                     Wie können wir Sie erreichen?
                   </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="company">Firma *</Label>
                    <Input
                      aria-invalid={Boolean(errors.company)}
                      aria-describedby={errors.company ? "company-error" : undefined}
                      id="company"
                      name="company"
                      placeholder="Ihre Firma"
                      value={formData.company}
                      onChange={handleChange}
                      required
                    />
                    {fieldError("company")}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contactName">Ansprechpartner *</Label>
                    <Input
                      aria-invalid={Boolean(errors.contactName)}
                      aria-describedby={errors.contactName ? "contactName-error" : undefined}
                      id="contactName"
                      name="contactName"
                      placeholder="Ihr Name"
                      value={formData.contactName}
                      onChange={handleChange}
                      required
                    />
                    {fieldError("contactName")}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">E-Mail *</Label>
                      <Input
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? "email-error" : undefined}
                        id="email"
                        name="email"
                        type="email"
                        placeholder="ihre@email.de"
                        value={formData.email}
                        onChange={handleChange}
                        required
                      />
                      {fieldError("email")}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">{formData.callback ? "Telefon *" : "Telefon"}</Label>
                      <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        placeholder="+49 123 456789"
                        value={formData.phone}
                        onChange={handleChange}
                        required={formData.callback}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? "phone-error" : undefined}
                      />
                      {fieldError("phone")}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step 2: Projektrahmen */}
            {currentStep === 2 && (
              <Card className="animate-fade-in">
                <CardHeader>
                  <CardTitle>Projektrahmen</CardTitle>
                  <CardDescription>
                    Was planen Sie?
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-3">
                    <Label id="roomType-label">Raumtyp *</Label>
                    <RadioGroup
                      name="roomType"
                      aria-labelledby="roomType-label"
                      aria-required="true"
                      aria-invalid={Boolean(errors.roomType)}
                      aria-describedby={errors.roomType ? "roomType-error" : undefined}
                      value={formData.roomType}
                      onValueChange={(value) => handleRadioChange("roomType", value)}
                      className="grid sm:grid-cols-2 gap-3"
                    >
                      {roomTypes.map((type) => (
                        <div key={type.id} className="flex items-center space-x-2">
                          <RadioGroupItem value={type.id} id={`room-type-${type.id}`} aria-invalid={Boolean(errors.roomType)} aria-describedby={errors.roomType ? "roomType-error" : undefined} />
                          <Label htmlFor={`room-type-${type.id}`} className="cursor-pointer font-normal">
                            {type.label}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                    {fieldError("roomType")}
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="roomCount">Anzahl Räume</Label>
                      <Input
                        id="roomCount"
                        name="roomCount"
                        placeholder="z.B. 1, 5, 20+"
                        value={formData.roomCount}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="timeline">Zeitrahmen</Label>
                      <Input
                        id="timeline"
                        name="timeline"
                        placeholder="z. B. in den nächsten 3 Monaten"
                        value={formData.timeline}
                        onChange={handleChange}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="budget">Budgetrahmen (optional)</Label>
                    <Input
                      id="budget"
                      name="budget"
                      placeholder="z.B. 50.000 - 100.000 €"
                      value={formData.budget}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="space-y-3">
                    <Label id="platform-label">UC-Plattform</Label>
                    <RadioGroup
                      name="platform"
                      aria-labelledby="platform-label"
                      value={formData.platform}
                      onValueChange={(value) => handleRadioChange("platform", value)}
                      className="grid sm:grid-cols-2 gap-3"
                    >
                      {platforms.map((platform) => (
                        <div key={platform.id} className="flex items-center space-x-2">
                          <RadioGroupItem value={platform.id} id={`uc-platform-${platform.id}`} />
                          <Label htmlFor={`uc-platform-${platform.id}`} className="cursor-pointer font-normal">
                            {platform.label}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step 3: Anforderungen */}
            {currentStep === 3 && (
              <Card className="animate-fade-in">
                <CardHeader>
                  <CardTitle>Anforderungen</CardTitle>
                  <CardDescription>
                    Was soll das System können?
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="existingSetup">Bestehende Ausstattung</Label>
                    <Textarea
                      id="existingSetup"
                      name="existingSetup"
                      placeholder="Beschreiben Sie kurz, was aktuell vorhanden ist (Display, Kamera, Mikrofon etc.)"
                      rows={3}
                      value={formData.existingSetup}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="space-y-3">
                    <Label>Gewünschte Funktionen (Mehrfachauswahl möglich)</Label>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {requirements.map((req) => (
                        <div key={req.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={req.id}
                            checked={formData.requirements.includes(req.id)}
                            onCheckedChange={() => handleRequirementToggle(req.id)}
                          />
                          <Label htmlFor={req.id} className="cursor-pointer font-normal">
                            {req.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="additionalInfo">Weitere Informationen</Label>
                    <Textarea
                      id="additionalInfo"
                      name="additionalInfo"
                      placeholder="Gibt es besondere Anforderungen oder Wünsche?"
                      rows={4}
                      value={formData.additionalInfo}
                      onChange={handleChange}
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step 4: Unterlagen */}
            {currentStep === 4 && (
              <Card className="animate-fade-in">
                <CardHeader>
                  <CardTitle>Unterlagen hochladen</CardTitle>
                  <CardDescription>
                    Haben Sie Grundrisse, bestehende Planungen oder andere Dokumente? (optional)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
                    <input
                      type="file"
                      id="fileUpload"
                      multiple
                      accept=".pdf,.dwg,.dxf,.jpg,.jpeg,.png,.doc,.docx"
                      onChange={handleFileChange}
                      aria-describedby="attachment-limit attachment-error"
                      aria-invalid={Boolean(fileError)}
                      className="hidden"
                    />
                    <label
                      htmlFor="fileUpload"
                      className="cursor-pointer flex flex-col items-center"
                    >
                      <Upload className="h-12 w-12 text-muted-foreground mb-4" />
                      <p className="text-sm font-medium text-foreground mb-1">
                        Dateien hierher ziehen oder klicken
                      </p>
                      <p id="attachment-limit" className="text-xs text-muted-foreground">
                        PDF, DWG, DXF, JPG, PNG, DOC – Formularlimit: 25 MB insgesamt (25.000.000 Bytes).
                      </p>
                    </label>
                  </div>

                  <p className="text-sm text-muted-foreground">Ausgewählt: {(attachmentTotalBytes(files) / 1_000_000).toFixed(2)} MB von 25 MB. Größere Unterlagen können nach der Anfrage abgestimmt werden.</p>
                  <p id="attachment-error" role={fileError ? "alert" : undefined} className="text-sm text-destructive">{fileError}</p>

                  {files.length > 0 && (
                    <div className="space-y-2">
                      <Label>Hochgeladene Dateien</Label>
                      <div className="space-y-2">
                        {files.map((file, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-3 bg-secondary rounded-lg"
                          >
                            <div className="flex items-center gap-3">
                              <File className="h-5 w-5 text-primary" />
                              <div>
                                <p className="text-sm font-medium">{file.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {(file.size / 1_000_000).toFixed(2)} MB
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              type="button"
                              aria-label={`${file.name} entfernen`}
                              onClick={() => removeFile(index)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-muted-foreground">
                    Die Dateien werden sicher übertragen und nur für die Bearbeitung 
                    Ihrer Anfrage verwendet.
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Step 5: Absenden */}
            {currentStep === 5 && (
              <Card className="animate-fade-in">
                <CardHeader>
                  <CardTitle>Anfrage absenden</CardTitle>
                  <CardDescription>
                    Fast geschafft! Bitte bestätigen Sie die Datenschutzerklärung.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="p-4 bg-secondary rounded-lg space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Firma:</span>
                      <span className="font-medium">{formData.company || "–"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Ansprechpartner:</span>
                      <span className="font-medium">{formData.contactName || "–"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">E-Mail:</span>
                      <span className="font-medium">{formData.email || "–"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Raumtyp:</span>
                      <span className="font-medium">
                        {roomTypes.find((r) => r.id === formData.roomType)?.label || "–"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Dateien:</span>
                      <span className="font-medium">{files.length} Datei(en)</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-start space-x-2">
                      <Checkbox
                        id="dsgvo"
                        aria-required="true"
                        aria-invalid={Boolean(errors.dsgvo)}
                        aria-describedby={errors.dsgvo ? "dsgvo-error" : undefined}
                        checked={formData.dsgvo}
                        onCheckedChange={(checked) =>
                          handleCheckboxChange("dsgvo", checked as boolean)
                        }
                      />
                      <Label htmlFor="dsgvo" className="text-sm font-normal leading-relaxed">
                        Ich habe die{" "}
                        <Link to="/datenschutz" className="text-primary hover:underline">
                          Datenschutzerklärung
                        </Link>{" "}
                         gelesen und stimme der Verarbeitung meiner Daten zu. *
                      </Label>
                    </div>

                    {fieldError("dsgvo")}
                    <div className="flex items-start space-x-2">
                      <Checkbox
                        id="callback"
                        checked={formData.callback}
                        onCheckedChange={(checked) =>
                          handleCheckboxChange("callback", checked as boolean)
                        }
                      />
                      <Label htmlFor="callback" className="text-sm font-normal">
                        Ich wünsche einen Rückruf zur Terminvereinbarung.
                      </Label>
                    </div>
                    {formData.callback && <Button type="button" variant="link" onClick={() => { setCurrentStep(1); setFocusField("phone"); }}>Telefonnummer für den Rückruf angeben</Button>}
                  </div>
                </CardContent>
              </Card>
            )}

            {submitError && <p role="alert" className="mt-6 text-sm text-destructive">{submitError}</p>}
            {/* Navigation */}
            <div className="flex justify-between mt-8">
              <Button
                variant="outline"
                type="button"
                onClick={prevStep}
                disabled={currentStep === 1}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Zurück
              </Button>

              {currentStep < 5 ? (
                <Button type="submit">
                  Weiter
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-glow"
                >
                  {isSubmitting ? "Wird gesendet..." : "Anfrage absenden"}
                  <CheckCircle className="ml-2 h-4 w-4" />
                </Button>
              )}
            </div>
          </form>
        </div>
      </section>
      <section className="pb-16 lg:pb-24">
        <div className="section-container">
          <div className="max-w-3xl mx-auto space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-4">Ein Gesamtkonzept für Raum, Technik und Nutzung</h2>
              <p className="text-muted-foreground leading-relaxed">
                Ein AV-Projekt beginnt mit der Frage, welche Aufgaben ein Raum erfüllen soll. Ein Boardroom
                mit hybriden Sitzungen benötigt ein anderes Konzept als ein Schulungsraum oder eine offene
                Besprechungszone. Die Anzahl der Teilnehmenden, die Raumtiefe und die Sitzordnung beeinflussen
                Displaygröße, Kameraperspektive und Mikrofonanordnung. Ebenso wichtig sind die Inhalte:
                Präsentationen, Tabellen und gemeinsame Whiteboard-Arbeit stellen unterschiedliche Anforderungen
                an Darstellung und Bedienung. SLT Technology Group plant und integriert die Komponenten als
                zusammenhängendes System. Der Blick auf die <Link to="/konferenzraum-ausstattung" className="text-primary hover:underline">Konferenzraum-Ausstattung</Link> hilft,
                diese Anforderungen einzuordnen, bevor einzelne Geräte festgelegt werden. Bei mehreren Räumen
                oder Standorten gehören einheitliche Bedienung und wiederverwendbare Raumkonzepte zu den
                relevanten Planungsfragen.
              </p>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-4">Plattformen und vorhandene Infrastruktur zusammendenken</h2>
              <p className="text-muted-foreground leading-relaxed">
                Für eine <Link to="/videokonferenzanlage" className="text-primary hover:underline">Videokonferenzanlage</Link> ist
                die vorhandene Plattform ebenso entscheidend wie die Hardware. Ein festes Raumsystem und
                eine Besprechung über das eigene Notebook unterscheiden sich bei Anmeldung, Anschlüssen
                und Geräteverwaltung. Kameras, Mikrofone und Lautsprecher müssen zum gewählten Betriebsmodell
                passen. Vorhandene Displays, Verkabelung und Netzwerkanschlüsse bilden den Ausgangspunkt
                für die technische Planung; ihre Weiterverwendung muss im Einzelfall geprüft werden.
                WLAN-Abdeckung, Netzwerksegmente und Sicherheitsvorgaben werden mit der zuständigen IT
                abgestimmt. Für kabellose Präsentation ist außerdem relevant, wie Gäste und Mitarbeitende
                Inhalte teilen dürfen. Eine passende Lösung berücksichtigt diese Schnittstellen von
                Beginn an, statt AV-Technik und Netzwerk getrennt zu behandeln.
              </p>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-4">Vom Einzelraum zum betreuten Rollout</h2>
              <p className="text-muted-foreground leading-relaxed">
                Bei einem standortübergreifenden Vorhaben werden Raumtypen, bestehende Ausstattung und
                Verantwortlichkeiten zusammen betrachtet. Der Projektrahmen umfasst neben den gewünschten
                Funktionen auch Budget und Zeitplan. Grundrisse und vorhandene Planungen können helfen,
                Montageorte, Leitungswege und Betrachtungsabstände zu beurteilen. Zur Umsetzung gehören
                Installation und Einrichtung; die spätere Betreuung sollte ebenfalls frühzeitig geklärt
                werden. Unsere <Link to="/managed-services" className="text-primary hover:underline">Managed Services</Link> umfassen
                je nach vereinbartem Leistungsumfang Service Desk, Monitoring, Wartung und abgestimmte
                Updates. Welche Aufgaben Ihre interne IT übernimmt und welche wir betreuen, wird
                individuell festgelegt. Unsere <Link to="/projekte" className="text-primary hover:underline">Referenzprojekte</Link> zeigen
                konkrete Beispiele für AV- und IT-Integration, darunter die mobile Videokonferenzstele
                beim Bank-Verlag in Köln mit Beratung, Installation, Einrichtung und After-Sales-Support.
              </p>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Projektanfrage;
