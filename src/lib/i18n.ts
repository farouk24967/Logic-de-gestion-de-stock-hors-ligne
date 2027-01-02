"use client"

import { useEffect } from "react"
import { create } from "zustand"

export type Lang = "fr" | "ar"

const KEY = "app_lang"

// Le français sert de clé : t("Produits") renvoie « المنتجات » en arabe.
// Un texte absent du dictionnaire reste en français.
const AR: Record<string, string> = {
  // Navigation
  "Vue d'ensemble": "نظرة عامة", "Tableau de Bord": "لوحة التحكم", "Assistant IA": "المساعد الذكي",
  "Scan": "مسح الباركود", "Analyses": "التحليلات", "Base de données": "قاعدة البيانات",
  "Catalogue": "الكتالوج", "Produits": "المنتجات", "Catégories": "الفئات", "Stock": "المخزون",
  "Pharmacie": "الصيدلية", "Stock Médicaments": "مخزون الأدوية", "Historique Ventes": "سجل المبيعات",
  "Ventes & Marketing": "المبيعات والتسويق", "Point de Vente": "نقطة البيع", "Coupons": "القسائم",
  "Finances": "المالية", "Dépenses": "المصاريف", "CRM": "العملاء", "Clients": "الزبائن",
  "Fournisseurs": "الموردون", "Employés": "الموظفون", "Paramètres": "الإعدادات",
  "Restaurant": "المطعم", "Menu / Carte": "قائمة الطعام", "Tables": "الطاولات",
  "E-commerce": "التجارة الإلكترونية", "Canaux de vente": "قنوات البيع",
  "Logistique": "اللوجستيك", "Entrepôts": "المستودعات", "Industriel": "الصناعة", "Production": "الإنتاج",
  "Équipe": "الفريق", "Administration": "الإدارة",
  // Connexion
  "Logiciel de gestion de stock": "برنامج إدارة المخزون", "Nom d'utilisateur": "اسم المستخدم",
  "Mot de passe": "كلمة المرور", "Entrez votre nom": "أدخل اسم المستخدم",
  "Entrez votre mot de passe": "أدخل كلمة المرور", "Se connecter": "تسجيل الدخول",
  "Connexion...": "جارٍ الاتصال...", "Veuillez remplir tous les champs": "يرجى ملء جميع الحقول",
  "Accès réservé. Vos identifiants vous ont été fournis.": "الدخول مخصص للمشتركين. تم تزويدكم ببيانات الدخول.",
  "Nom d'utilisateur ou mot de passe incorrect": "اسم المستخدم أو كلمة المرور غير صحيحة",
  "Déconnexion": "تسجيل الخروج",
  // Alertes
  "Alertes stock": "تنبيهات المخزون", "Lots expirés": "دفعات منتهية الصلاحية",
  "Expirent bientôt (90 jours)": "تنتهي قريبًا (90 يومًا)", "Rupture de stock": "نفاد المخزون",
  "Sous le seuil d'alerte": "أقل من حد التنبيه", "Aucune alerte, tout est en ordre.": "لا توجد تنبيهات، كل شيء على ما يرام.",
  "Voir le stock": "عرض المخزون", "Lot": "الدفعة", "Quantité": "الكمية", "Expiration": "الانتهاء",
  "Expiré": "منتهي", "jours": "أيام",
  // Export / facture
  "Exporter Excel": "تصدير إلى Excel", "Facture A4": "فاتورة A4", "Facture": "فاتورة",
  "Date": "التاريخ", "Désignation": "البيان", "Qté": "الكمية", "Prix unitaire": "سعر الوحدة",
  "Montant": "المبلغ", "Sous-total": "المجموع الفرعي", "Réduction": "التخفيض", "Total": "المجموع",
  "Mode de paiement": "طريقة الدفع", "Espèces": "نقدًا", "Carte": "بطاقة", "Mobile": "هاتف",
  "Merci pour votre confiance.": "شكرًا لثقتكم.",
  // Équipe / admin
  "Mon équipe": "فريقي", "Ajouter un utilisateur": "إضافة مستخدم", "Rôle": "الدور",
  "Vendeur": "بائع", "Gérant": "مسير", "Propriétaire": "المالك", "Créer": "إنشاء",
  "Supprimer": "حذف", "Licence": "الاشتراك", "Actif": "نشط", "Suspendu": "موقوف",
  "Expire le": "ينتهي في", "Enregistrer": "حفظ", "Nouveau mot de passe": "كلمة مرور جديدة",
  "Langue": "اللغة", "Stockage": "التخزين", "Sauvegarde": "النسخ الاحتياطي", "Actualiser": "تحديث", "sur": "من", "Restant": "المتبقي",
  "Activer": "تفعيل", "Désactiver": "إيقاف", "Plus tard": "لاحقًا", "Inventaire": "الجرد", "Notifications": "الإشعارات",
  "Ventes": "المبيعات", "Ventes pharmacie": "مبيعات الصيدلية", "Règles de réapprovisionnement": "قواعد إعادة التموين",
  "Expéditions": "الشحنات", "Lots / séries": "الدفعات / الأرقام التسلسلية", "Nomenclatures": "قوائم المواد",
  // Actions simples et éléments communs
  "Ajouter": "إضافة", "Modifier": "تعديل", "Éditer": "تحرير", "Valider": "تأكيد", "Confirmer": "تأكيد",
  "Annuler": "إلغاء", "Fermer": "إغلاق", "Ouvrir": "فتح", "Rechercher": "بحث", "Recherche": "بحث",
  "Filtrer": "تصفية", "Trier": "ترتيب", "Effacer": "مسح", "Vider": "إفراغ", "Réinitialiser": "إعادة تعيين",
  "Retour": "رجوع", "Suivant": "التالي", "Précédent": "السابق", "Continuer": "متابعة", "Terminer": "إنهاء",
  "Oui": "نعم", "Non": "لا", "Fermer la fenêtre": "إغلاق النافذة", "Choisir": "اختيار",
  "Sélectionner": "تحديد", "Tout sélectionner": "تحديد الكل", "Aucun résultat": "لا توجد نتائج",
  "Aucun élément": "لا توجد عناصر", "Aucune donnée": "لا توجد بيانات", "Chargement…": "جارٍ التحميل…",
  "Chargement...": "جارٍ التحميل...", "Veuillez patienter": "يرجى الانتظار", "Enregistrer les modifications": "حفظ التغييرات",
  "Enregistrer": "حفظ", "En cours...": "جارٍ التنفيذ...", "Traitement...": "جارٍ المعالجة...",
  "Succès": "تم بنجاح", "Erreur": "خطأ", "Attention": "تنبيه", "Information": "معلومات",
  "Opération réussie": "تمت العملية بنجاح", "Une erreur est survenue": "حدث خطأ",
  "Aucune information disponible": "لا توجد معلومات متاحة", "Obligatoire": "مطلوب",
  "Facultatif": "اختياري", "Nom": "الاسم", "Prénom": "الاسم الأول", "Téléphone": "الهاتف",
  "Adresse": "العنوان", "Email": "البريد الإلكتروني", "Description": "الوصف", "Notes": "ملاحظات",
  "Code": "الرمز", "Référence": "المرجع", "Statut": "الحالة", "Type": "النوع", "Actions": "الإجراءات",
  "Détails": "التفاصيل", "Aperçu": "معاينة", "Historique": "السجل", "Aujourd'hui": "اليوم",
  "Hier": "أمس", "Cette semaine": "هذا الأسبوع", "Ce mois": "هذا الشهر", "Date de début": "تاريخ البداية",
  "Date de fin": "تاريخ النهاية", "Du": "من", "Au": "إلى", "Heure": "الوقت",
  "Prix": "السعر", "Prix d'achat": "سعر الشراء", "Prix de vente": "سعر البيع", "Bénéfice": "الربح",
  "Marge": "الهامش", "Remise": "خصم", "Promotion": "عرض ترويجي", "Total général": "الإجمالي العام",
  "Moyen de paiement": "وسيلة الدفع", "Paiement": "الدفع", "Payé": "مدفوع", "Non payé": "غير مدفوع",
  "En attente": "قيد الانتظار", "Annulé": "ملغى", "Terminé": "مكتمل", "Brouillon": "مسودة",
  "Disponible": "متاح", "Indisponible": "غير متاح", "En stock": "متوفر في المخزون", "En rupture": "نفد المخزون",
  "Faible": "منخفض", "Élevé": "مرتفع", "Minimum": "الحد الأدنى", "Maximum": "الحد الأقصى",
  "Unité": "الوحدة", "Unités": "وحدات", "Pièce": "قطعة", "Pièces": "قطع",
  "Mois": "شهر", "Année": "سنة", "Jour": "يوم", "Semaine": "أسبوع",
  "Nom du produit": "اسم المنتج", "Ajouter un produit": "إضافة منتج", "Modifier le produit": "تعديل المنتج",
  "Supprimer le produit": "حذف المنتج", "Catégorie": "الفئة", "Choisir une catégorie": "اختر فئة",
  "Code-barres": "الرمز الشريطي", "Scanner": "مسح", "Scanner un produit": "مسح منتج",
  "Quantité en stock": "الكمية في المخزون", "Seuil d'alerte": "حد التنبيه",
  "Stock disponible": "المخزون المتاح", "Mouvement de stock": "حركة المخزون",
  "Ajouter au panier": "إضافة إلى السلة", "Panier": "السلة", "Vider le panier": "إفراغ السلة",
  "Passer la commande": "إتمام الطلب", "Valider la vente": "تأكيد البيع", "Nouvelle vente": "عملية بيع جديدة",
  "Montant reçu": "المبلغ المستلم", "Monnaie à rendre": "الباقي للزبون", "Reste à payer": "المبلغ المتبقي",
  "Reçu": "الإيصال", "Imprimer": "طباعة", "Télécharger": "تنزيل", "Importer": "استيراد",
  "Importation": "استيراد", "Exportation": "تصدير", "Choisir un fichier": "اختر ملفًا",
  "Aucune vente trouvée": "لم يتم العثور على مبيعات", "Aucun produit trouvé": "لم يتم العثور على منتجات",
  "Confirmer la suppression ?": "هل تؤكد الحذف؟", "Cette action est irréversible.": "هذا الإجراء لا يمكن التراجع عنه.",
  "Voulez-vous continuer ?": "هل تريد المتابعة؟", "Les modifications ont été enregistrées.": "تم حفظ التغييرات.",
  "Paramètres généraux": "الإعدادات العامة", "Informations du magasin": "معلومات المتجر",
  "Nom du magasin": "اسم المتجر", "Adresse du magasin": "عنوان المتجر", "Logo": "الشعار",
  "Apparence": "المظهر", "Thème": "السمة", "Clair": "فاتح", "Sombre": "داكن",
  "Mode sombre": "الوضع الداكن", "Mode clair": "الوضع الفاتح", "Préférences": "التفضيلات",
  "Sécurité": "الأمان", "Compte": "الحساب", "Mon compte": "حسابي", "Comptes utilisateurs": "حسابات المستخدمين",
  "Créer un compte employé": "إنشاء حساب موظف", "Comptes de votre équipe": "حسابات فريقك",
  "Nom d'utilisateur existe déjà.": "اسم المستخدم موجود بالفعل.", "Mot de passe trop court": "كلمة المرور قصيرة جدًا",
  "Le mot de passe doit contenir au moins 8 caractères.": "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.",
  "Compte créé": "تم إنشاء الحساب", "Désactiver": "تعطيل", "Activer": "تفعيل",
  "Supprimer le compte": "حذف الحساب", "Aucun compte employé pour le moment.": "لا توجد حسابات موظفين حاليًا.",
  "Vendeur — caisse et opérations quotidiennes, menus sensibles bloqués": "بائع — نقطة البيع والعمليات اليومية، مع حظر القوائم الحساسة",
  "Gérant — gestion du magasin, paramètres administrateur bloqués": "مسير — إدارة المتجر دون إعدادات المسؤول",
  "Mode hors ligne": "وضع عدم الاتصال", "Connexion Internet": "اتصال الإنترنت",
  "Sauvegarder": "نسخ احتياطي", "Restaurer": "استعادة", "Créer une sauvegarde": "إنشاء نسخة احتياطية",
  "Restaurer une sauvegarde": "استعادة نسخة احتياطية", "Dernière sauvegarde": "آخر نسخة احتياطية",
  "Aucune sauvegarde": "لا توجد نسخة احتياطية", "Données": "البيانات", "Synchronisation": "المزامنة",
  "Connecté": "متصل", "Déconnecté": "غير متصل", "En ligne": "متصل بالإنترنت", "Hors ligne": "دون اتصال بالإنترنت",
  "Bienvenue": "مرحبًا", "Bienvenue sur Inventra": "مرحبًا بك في Inventra",
  "Aide": "المساعدة", "Aide & formation": "المساعدة والتدريب", "Centre d'aide": "مركز المساعدة",
  "Version": "الإصدار", "À propos": "حول التطبيق", "Langue de l'application": "لغة التطبيق",
  "Français": "الفرنسية", "Arabe": "العربية", "Choisir la langue": "اختر اللغة",
  "Journal des opérations": "سجل العمليات", "Clôture de journée": "إغلاق اليوم",
  "Calendrier commercial": "التقويم التجاري", "Personnalisation": "التخصيص",
  "Adhkar": "الأذكار", "Devis & interventions": "عروض الأسعار والتدخلات",
  "Crédits & dettes": "الديون والمستحقات", "Étiquettes": "الملصقات",
  "Péremption": "تاريخ الصلاحية", "Règles de réapprovisionnement": "قواعد إعادة التزويد",
  "Menu / Carte": "قائمة الطعام", "Tables": "الطاولات", "Entrepôts": "المخازن",
  "Canaux de vente": "قنوات البيع", "Production": "الإنتاج", "Coupons": "قسائم الخصم",
  "Dépenses": "المصروفات", "Fournisseurs": "الموردون", "Clients": "العملاء",
  "Employés": "الموظفون", "Comptes utilisateurs": "حسابات المستخدمين",
  "Réduction": "التخفيض", "Sous-total": "المجموع الفرعي", "Total": "الإجمالي",
  "Année en cours": "السنة الحالية", "Mois en cours": "الشهر الحالي",
  "Afficher": "عرض", "Masquer": "إخفاء", "Voir tout": "عرض الكل", "Voir plus": "عرض المزيد",
  "Copier": "نسخ", "Copié": "تم النسخ", "Partager": "مشاركة", "Actualiser la page": "تحديث الصفحة",
  "Sélectionner une date": "اختر تاريخًا", "Aucune date sélectionnée": "لم يتم اختيار تاريخ",
  "Créer maintenant": "إنشاء الآن", "Commencer": "ابدأ", "Ignorer": "تخطي",
  "Enregistrer et fermer": "حفظ وإغلاق", "Quitter": "خروج", "Retour à l'accueil": "العودة إلى الرئيسية",

  // Point de vente
  "Bon de caisse": "إيصال البيع", "Point de Vente": "نقطة البيع", "Ajouter ce produit": "إضافة هذا المنتج",
  "Enregistrer et ajouter au panier": "حفظ وإضافة إلى السلة", "Aucun produit disponible. Ajoutez des produits d'abord.": "لا توجد منتجات متاحة. أضف منتجات أولاً.",
  "Panier vide": "السلة فارغة", "Cliquez sur un produit pour l'ajouter": "اضغط على المنتج لإضافته",
  "PROMO": "عرض", "Remise rapide :": "خصم سريع:", "Prix initial": "السعر الأصلي", "Client": "العميل",
  "Ne pas utiliser de points": "عدم استخدام النقاط", "Promotions sur les articles": "العروض على المنتجات",
  "Remise panier": "خصم السلة", "Sans remise": "بدون خصم", "Calcul rapide de monnaie": "حساب سريع للباقي",
  "Stock insuffisant : corrigez le panier": "المخزون غير كافٍ: يرجى تعديل السلة",
  "Finaliser la Vente": "إتمام البيع", "Création du bon…": "جارٍ إنشاء الإيصال…",
  // Produits et catalogue
  "Scanner et reconnaître le produit": "مسح المنتج والتعرف عليه", "Scannez un QR code ou un code-barres : le produit est ajouté puis vous pouvez le modifier.": "امسح رمز QR أو الرمز الشريطي لإضافة المنتج ثم تعديله.",
  "Toutes catégories": "كل الفئات", "Tous types": "كل الأنواع", "Tous status": "كل الحالات",
  "Archivé": "مؤرشف", "SKU": "رمز المنتج", "Prix Vente": "سعر البيع", "Nom du produit *": "اسم المنتج *",
  "Générer": "إنشاء", "Status": "الحالة", "Prix d'achat (DA)": "سعر الشراء (دج)", "Prix de vente (DA)": "سعر البيع (دج)",
  "Fournisseur": "المورد", "— Aucun —": "— لا يوجد —", "Stock minimum": "الحد الأدنى للمخزون",
  "Principale": "رئيسية", "Aucune image": "لا توجد صورة", "Ajoutez une photo ou une URL": "أضف صورة أو رابطًا",
  "Génération...": "جارٍ الإنشاء...", "Erreur de génération": "خطأ أثناء الإنشاء",
  "Modification en masse": "تعديل جماعي", "Champ à modifier": "الحقل المراد تعديله",
  "Nouvelle valeur": "القيمة الجديدة", "Nouveau status": "الحالة الجديدة",
  // Tableau de bord
  "Chiffre d'affaires cumulé": "إجمالي رقم الأعمال", "Nombre de ventes": "عدد المبيعات",
  "Les 7 derniers jours": "آخر 7 أيام", "Évolution du chiffre d'affaires": "تطور رقم الأعمال",
  "Activité de la semaine": "نشاط الأسبوع", "Détail journalier des encaissements": "تفاصيل المقبوضات اليومية",
  "Produits les plus vendus": "المنتجات الأكثر مبيعًا", "Classement par quantité vendue": "الترتيب حسب الكمية المباعة",
  "Aucune vente pour le moment": "لا توجد مبيعات حاليًا", "Vigilance sur les stocks": "تنبيه بشأن المخزون",
  "Produits à réapprovisionner": "منتجات تحتاج إلى إعادة التزويد", "Voir les produits": "عرض المنتجات",
  "Dernières ventes": "آخر المبيعات", "Les huit dernières opérations enregistrées": "آخر ثماني عمليات مسجلة",
  "Ouvrir le journal": "فتح سجل العمليات", "Aucune vente enregistrée": "لم يتم تسجيل أي مبيعات",
  // Paramètres
  "Gérez votre magasin, profil et préférences.": "أدر متجرك وملفك الشخصي وتفضيلاتك.",
  "Profil Utilisateur": "ملف المستخدم", "Informations du Magasin": "معلومات المتجر", "Changer le logo": "تغيير الشعار",
  "Devise": "العملة", "Dinar Algérien (DA)": "الدينار الجزائري (دج)", "Euro (€)": "اليورو (€)", "Dollar ($)": "الدولار ($)",
  "English": "الإنجليزية", "Thèmes des fêtes et occasions": "سمات الأعياد والمناسبات",
  "Occasion à afficher": "المناسبة المراد عرضها", "Automatique (calendrier)": "تلقائي (حسب التقويم)",
  "Désactiver les décorations saisonnières": "تعطيل الزخارف الموسمية", "Les dix dernières nuits du Ramadan": "العشر الأواخر من رمضان",
  "Ajustement du calendrier hégirien": "تعديل التقويم الهجري", "Aucun ajustement": "دون تعديل",
  "Menus et tableau de bord": "القوائم ولوحة التحكم", "Menus visibles": "القوائم الظاهرة",
  "Blocs du tableau de bord": "عناصر لوحة التحكم", "Enregistrer ces choix": "حفظ هذه الاختيارات",
  "Options du logiciel": "خيارات البرنامج", "Programme de fidélité": "برنامج الولاء",
  "Activer le programme": "تفعيل البرنامج", "Attribuer et utiliser des points de fidélité": "منح واستخدام نقاط الولاء",
  "Montant dépensé pour 1 point (DA)": "المبلغ المطلوب لنقطة واحدة (دج)",
  "Points nécessaires pour une récompense": "النقاط المطلوبة للحصول على مكافأة",
  "Réductions disponibles (2 à 3 choix)": "الخصومات المتاحة (خياران إلى ثلاثة)",
  "Nom de la récompense": "اسم المكافأة", "Type de réduction": "نوع الخصم", "Pourcentage (%)": "النسبة المئوية (%)",
  "Montant (DA)": "المبلغ (دج)", "Valeur": "القيمة", "Mon commerce": "متجري",
  "Appliquer ces métiers": "تطبيق هذه الأنشطة", "Mes catégories": "فئاتي", "Type d'activité": "نوع النشاط",
  "Activez un ou plusieurs métiers : leurs modules apparaissent dans tout le logiciel.": "فعّل نشاطًا واحدًا أو أكثر لتظهر وحداته في البرنامج.",
  "Réseaux Sociaux & Contact": "الشبكات الاجتماعية والاتصال", "Facebook": "فيسبوك", "Instagram": "إنستغرام",
  "Twitter / X": "تويتر / X", "WhatsApp": "واتساب", "Email contact": "البريد الإلكتروني للتواصل",
  "Sauvegarde & Restauration": "النسخ الاحتياطي والاستعادة", "Ouvrir la page Sauvegarde": "فتح صفحة النسخ الاحتياطي",
  "Zone de Danger": "منطقة الخطر", "Effacer toutes mes données": "حذف جميع بياناتي",
  "Êtes-vous sûr ?": "هل أنت متأكد؟"

}

/** Traduction exacte et sûre des libellés connus, sans toucher aux données métier. */
export function translateArabicText(value: string): string {
  const trimmed = value.trim()
  const translated = AR[trimmed]
  if (!translated) return value
  return value.replace(trimmed, translated)
}

type LangState = { lang: Lang; setLang: (l: Lang) => void }

export const useLang = create<LangState>((set) => ({
  lang: "fr",
  setLang: (lang) => {
    try { localStorage.setItem(KEY, lang) } catch {}
    set({ lang })
  },
}))

/** À appeler une fois dans un composant racine : lit la langue enregistrée et applique le sens d'écriture. */
export function useInitLang() {
  const lang = useLang((s) => s.lang)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY)
      if (saved === "ar" || saved === "fr") useLang.setState({ lang: saved })
    } catch {}
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"
  }, [lang])
}

/** Traduction : t("Produits") */
export function useT() {
  const lang = useLang((s) => s.lang)
  return (fr: string) => (lang === "ar" ? translateArabicText(fr) : fr)
}
