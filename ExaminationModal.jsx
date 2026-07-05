import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { ChevronLeft, ChevronRight, Activity, FlaskConical, History, Send, Beaker, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { completeExamination, referToClinic } from '../store/appointmentsSlice';
import { requestLabTest } from '../store/labSlice';
import { useToast } from "@/hooks/use-toast";

import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionItem } from '@/components/ui/accordion';

export default function ExaminationModal({ open, onOpenChange, appointment, patient, onNext, onPrev, hasNext, hasPrev, isHistory = false }) {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { user } = useSelector((state) => state.auth);
  const { list: labResults } = useSelector((state) => state.lab);
  
  // If it's history, default to "sonuclar" tab
  const [activeTab, setActiveTab] = useState(isHistory ? "sonuclar" : "muayene");
  const { register, handleSubmit, reset } = useForm();
  
  // Test Request Form State
  const [selectedTest, setSelectedTest] = useState("Kan Testi 1 (Hemogram)");
  
  // Referral Form State
  const [selectedClinic, setSelectedClinic] = useState("c1");
  const [referralNote, setReferralNote] = useState("");

  const isER = user?.role === 'er_doctor';

  // Form Verilerini Mevcut Randevu Notlarıyla Doldur veya Sıfırla
  useEffect(() => {
    if (appointment) {
      reset({
        sikayet: appointment.sikayet || "",
        tani: appointment.tani || "",
        recete: appointment.recete || ""
      });
    }
  }, [appointment, reset]);

  // Filter lab results for this patient
  const patientLabs = labResults.filter(l => l.patientId === patient?.id);

  const onSubmitMuayene = (data) => {
    const notes = { ...data };
    if (!appointment.doctorId) {
      notes.doctorId = user.id;
    }
    dispatch(completeExamination({ appointmentId: appointment.id, notes }));
    toast({
      variant: "success",
      title: isHistory ? "Notlar Güncellendi" : "Muayene Tamamlandı",
      description: `${patient.adSoyad} isimli hastanın notları kaydedildi.`,
    });
    if (hasNext) onNext();
    else onOpenChange(false);
  };

  const handleTestRequest = () => {
    dispatch(requestLabTest({
      patientId: patient.id,
      doctorId: user.id,
      testType: selectedTest
    })).unwrap().then(() => {
      toast({
        variant: "success",
        title: "Tetkik Sonucu Hazır!",
        description: `${selectedTest} sonucu çıktı. "Geçmiş Sonuçlar" sekmesinden inceleyebilirsiniz.`,
      });
    }).catch((err) => {
      console.error("Laboratuvar istek hatası:", err);
    });
    toast({
      title: "Tetkik İsteği Gönderildi",
      description: `${selectedTest} için laboratuvara/radyolojiye istek düşüldü. Lütfen bekleyin.`,
    });
  };

  const handleReferral = () => {
    if(!referralNote) {
      toast({ variant: "destructive", title: "Hata", description: "Lütfen sevk notu giriniz."});
      return;
    }
    dispatch(referToClinic({
      appointmentId: appointment.id,
      targetClinicId: selectedClinic,
      referralNote,
      patientId: patient.id,
      date: appointment.tarih, // Same day
      time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute:'2-digit' }) // Current time
    }));
    toast({
      variant: "success",
      title: "Hasta Sevk Edildi",
      description: "Hasta ilgili kliniğe acil önceliği ile aktarıldı.",
    });
    if (hasNext) onNext();
    else onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="modal-content-lg">
        
        {/* Navigation Header */}
        <div className="modal-header-nav">
          {!isHistory && (
            <Button variant="outline" size="sm" onClick={onPrev} disabled={!hasPrev}>
              <ChevronLeft className="w-4 h-4 mr-1" /> Önceki Hasta
            </Button>
          )}
          <div className="modal-patient-info">
            <h3 className="modal-patient-name">{patient?.adSoyad}</h3>
            <p className="modal-patient-tc">TC: {patient?.tcNo} | {patient?.cinsiyet}</p>
          </div>
          {!isHistory && (
            <Button variant="outline" size="sm" onClick={onNext} disabled={!hasNext}>
              Sonraki Hasta <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="modal-tabs-root">
          <TabsList className="modal-tabs-list">
            <TabsTrigger value="muayene"><Activity className="w-4 h-4 mr-2"/> {isHistory ? "Geçmiş Notlar" : "Muayene"}</TabsTrigger>
            {!isHistory && <TabsTrigger value="tetkik"><FlaskConical className="w-4 h-4 mr-2"/> Tetkik İste</TabsTrigger>}
            <TabsTrigger value="sonuclar" className={isHistory ? "col-span-2" : ""}><History className="w-4 h-4 mr-2"/> Geçmiş Sonuçlar</TabsTrigger>
            {!isHistory && <TabsTrigger value="sevk"><Send className="w-4 h-4 mr-2"/> Sevk (Acil)</TabsTrigger>}
          </TabsList>

          {/* TAB 1: MUAYENE */}
          <TabsContent value="muayene" className="modal-tabs-content">
            {appointment.isReferral && (
              <div className="referral-alert-wrapper">
                <h4 className="referral-alert-title">
                  <AlertCircle className="w-4 h-4 mr-2" /> Acilden Sevk Notu
                </h4>
                <p className="referral-alert-text">{appointment.referralNote}</p>
              </div>
            )}
            
            <form onSubmit={handleSubmit(onSubmitMuayene)} className="space-y-4">
              <div className="form-group">
                <Label>Şikayet ve Anamnez</Label>
                <Textarea placeholder="Hastanın şikayetleri..." className="min-h-[100px]" {...register("sikayet")} />
              </div>
              <div className="form-group">
                <Label>Klinik Bulgular ve Tanı</Label>
                <Textarea placeholder="Fiziksel muayene bulguları ve tanı..." className="min-h-[100px]" {...register("tani")} />
              </div>
              <div className="form-group">
                <Label>Reçete Edilecek İlaçlar</Label>
                <Textarea placeholder="İlaç doz ve kullanım şekilleri..." className="min-h-[80px]" {...register("recete")} />
              </div>
              <div className="flex justify-end pt-4">
                <Button type="submit" size="lg">
                  <CheckCircle2 className="w-5 h-5 mr-2" /> {isHistory ? "Notları Güncelle" : "Muayeneyi Tamamla"}
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* TAB 2: TETKİK İSTE */}
          <TabsContent value="tetkik" className="modal-tabs-content">
             <div className="test-request-wrapper">
                <div>
                  <h3 className="test-request-title">
                    <Beaker className="w-5 h-5 mr-2 text-primary" /> Yeni Tetkik İste
                  </h3>
                  <p className="test-request-desc">Sistemde entegre laboratuvar ve görüntüleme merkezine istek gönderir. Sonuçlar 5 saniye içinde simüle edilir.</p>
                  
                  <div className="flex items-end gap-4">
                    <div className="form-group flex-1">
                      <Label>Tetkik Türü</Label>
                      <select 
                        className="custom-select-input"
                        value={selectedTest}
                        onChange={(e) => setSelectedTest(e.target.value)}
                      >
                        <option value="Kan Testi 1 (Hemogram)">Kan Testi 1 (Hemogram)</option>
                        <option value="Kan Testi 2 (Biyokimya)">Kan Testi 2 (Biyokimya)</option>
                        <option value="Kan Testi 3 (Hormon)">Kan Testi 3 (Hormon)</option>
                        <option value="MR">MR (Manyetik Rezonans)</option>
                        <option value="Röntgen">Röntgen</option>
                      </select>
                    </div>
                    <Button onClick={handleTestRequest} className="w-32">Test İste</Button>
                  </div>
                </div>

                {/* Show Pending Tests here as a quick indicator */}
                <div className="space-y-3">
                  {patientLabs.filter(l => l.status === "Bekleniyor...").map(lab => (
                    <div key={lab.id} className="pending-test-item">
                      <div className="pending-test-title">
                        <Activity className="w-4 h-4 mr-2 animate-pulse" />
                        <span>{lab.type} işleniyor...</span>
                      </div>
                      <Badge variant="outline" className="pending-test-badge">Bekleniyor...</Badge>
                    </div>
                  ))}
                </div>
             </div>
          </TabsContent>

          {/* TAB 3: GEÇMİŞ SONUÇLAR */}
          <TabsContent value="sonuclar" className="modal-tabs-content-pr">
             <div className="space-y-4">
               {patientLabs.length === 0 && (
                 <div className="empty-labs-state">
                   <FileText className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                   Bu hastaya ait geçmiş laboratuvar veya radyoloji kaydı bulunmuyor.
                 </div>
               )}

               <Accordion>
                 {patientLabs.filter(l => l.status === "Çıktı").map((lab, idx) => (
                   <AccordionItem 
                     key={lab.id} 
                     title={
                       <div>
                         <h4 className="modal-patient-name">{lab.type}</h4>
                         <span className="modal-patient-tc">{new Date(lab.date).toLocaleString('tr-TR')}</span>
                       </div>
                     } 
                     badge={<Badge className="bg-green-100 text-green-800 hover:bg-green-100">Sonuç Çıktı</Badge>}
                     defaultOpen={idx === 0} // Open the first one by default
                   >
                     <div className="lab-result-body">
                       {(lab.type === 'MR' || lab.type === 'Röntgen') && (
                         <div className="xray-card">
                           <div className="xray-thumbnail">
                             {/* Placeholder X-Ray/MR Image */}
                             <img 
                               src="https://images.unsplash.com/photo-1530497610245-94d3c16cda28?q=80&w=400&auto=format&fit=crop" 
                               alt="X-Ray Placeholder" 
                               className="xray-img"
                             />
                           </div>
                           <div className="xray-info">
                             <h5 className="xray-title">Görüntüleme Sonucu</h5>
                             <p className="xray-desc">Sol yanda görülen röntgen/MR kesiti sisteme başarıyla yüklenmiştir. Radyoloji uzmanı notları aşağıdadır.</p>
                             {lab.results.map((r, i) => (
                               <div key={i} className="xray-note">
                                 <strong>{r.name}:</strong> {r.value}
                               </div>
                             ))}
                           </div>
                         </div>
                       )}

                       {/* Sadece Kan testleri için tabloyu göster */}
                       {lab.type.includes('Kan Testi') && (
                         <table className="lab-result-table">
                            <thead className="lab-result-thead">
                              <tr>
                                <th className="px-4 py-2 font-medium">Parametre</th>
                                <th className="px-4 py-2 font-medium">Sonuç</th>
                                <th className="px-4 py-2 font-medium">Birim</th>
                                <th className="px-4 py-2 font-medium">Referans Aralığı</th>
                                <th className="px-4 py-2 font-medium">Durum</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {lab.results.map((r, i) => (
                                <tr key={i} className="hover:bg-slate-50/50">
                                  <td className="px-4 py-2 font-medium text-slate-700">{r.name}</td>
                                  <td className={`px-4 py-2 font-semibold ${r.flag === 'YÜKSEK' || r.flag === 'ANORMAL' ? 'text-red-600' : r.flag === 'DÜŞÜK' ? 'text-blue-600' : 'text-slate-700'}`}>
                                    {r.value}
                                  </td>
                                  <td className="px-4 py-2 text-slate-500">{r.unit}</td>
                                  <td className="px-4 py-2 text-slate-500">{r.reference}</td>
                                  <td className="px-4 py-2">
                                    {r.flag === 'NORMAL' && <Badge variant="outline" className="badge-normal">NORMAL</Badge>}
                                    {r.flag === 'YÜKSEK' && <Badge variant="outline" className="badge-high">YÜKSEK</Badge>}
                                    {r.flag === 'DÜŞÜK' && <Badge variant="outline" className="badge-low">DÜŞÜK</Badge>}
                                    {r.flag === 'ANORMAL' && <Badge variant="outline" className="badge-high">ANORMAL</Badge>}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                         </table>
                       )}
                     </div>
                   </AccordionItem>
                 ))}
               </Accordion>
             </div>
          </TabsContent>

          {/* TAB 4: SEVK İŞLEMLERİ */}
          <TabsContent value="sevk" className="flex-1 overflow-y-auto pb-6">
            {isER ? (
              <div className="space-y-6">
                <div className="referral-box">
                  <h3 className="referral-box-title">Acilden Polikliniğe Sevk</h3>
                  <p className="referral-box-desc">Bu hastanın durumu ilgili uzmanlık alanı gerektiriyorsa sevk edebilirsiniz. Hasta acil önceliği ile sevk edilen kliniğin ilk sırasına yerleşir.</p>
                  
                  <div className="space-y-4">
                    <div className="form-group">
                      <Label>Hedef Poliklinik</Label>
                      <select 
                        className="custom-select-input"
                        value={selectedClinic}
                        onChange={(e) => setSelectedClinic(e.target.value)}
                      >
                        <option value="c1">Dahiliye Polikliniği</option>
                        <option value="c2">Kardiyoloji Polikliniği</option>
                        <option value="c3">Ortopedi Polikliniği</option>
                        <option value="c4">Göz Polikliniği</option>
                        <option value="c5">KBB Polikliniği</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <Label>Sevk Notu (Hedef Hekim İçin)</Label>
                      <Textarea 
                        placeholder="Örn: Hastanın tansiyonu düşürülemedi, detaylı kardiyolojik tetkik rica olunur." 
                        className="min-h-[100px]"
                        value={referralNote}
                        onChange={(e) => setReferralNote(e.target.value)}
                      />
                    </div>
                    <div className="flex justify-end pt-2">
                      <Button variant="destructive" onClick={handleReferral}>
                        <Send className="w-4 h-4 mr-2" /> Hastayı Kliniğe Sevk Et
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="empty-labs-state">
                Bu sekme yalnızca Acil Servis (ER) doktorlarının kullanımına açıktır.
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
