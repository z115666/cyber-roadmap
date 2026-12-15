// Catálogo inicial de la ruta. Versión de datos: subir DATA_VERSION al cambiar el catálogo.
// estado: done | doing | todo | parked   ·   fase: 0 (hecho) 1 (ahora) 2 (año 2) 3 (año 3+) A (aparcado)
// coste: gratis | bonificable | pago   ·   badge: credly | ms | propio | no
export const DATA_VERSION = 6;

export const ITEMS = [
  // ── HECHO ───────────────────────────────────────────
  { id:"aenor-27001-ia", t:"ISO/IEC 27001 Implantación + Auditor Interno (AENOR)", area:"GRC", fase:0, estado:"done", coste:"bonificable", badge:"propio", url:"https://www.aenor.com/", nota:"Nota 9,80 (oct-2026). Certificado IQNet." },
  { id:"aenor-27001-al", t:"Auditor/a Líder ISO/IEC 27001 – S-0A (AENOR, IQNet)", area:"GRC", fase:0, estado:"done", coste:"bonificable", badge:"propio", url:"https://www.aenor.com/p/formacion/seguridad-de-la-informacion/curso-s-0a-auditor-a-lider-iso-27001", nota:"Completado nov-2026." },

  // ── FASE 1 · AHORA (máx. 3 en curso a la vez) ───────
  { id:"letsdefend-soc", t:"LetsDefend – SOC Analyst path (Fundamentals → IR → Phishing → Malware)", area:"Blue Team", fase:1, estado:"doing", coste:"gratis", badge:"propio", url:"https://letsdefend.io/", nota:"Ya completado el capítulo 1 de SOC Fundamentals." },
  { id:"fortinet-nse1", t:"Fortinet NSE 1 – Cybersecurity and Cloud Fundamentals", area:"Redes", fase:1, estado:"doing", coste:"gratis", badge:"credly", url:"https://training.fortinet.com/local/library/", nota:"11 h, 10 módulos, 80 % en quizzes." },
  { id:"ms-defender-xdr", t:"MS Applied Skills – Defend against cyberthreats with Defender XDR", area:"Microsoft/Cloud", fase:1, estado:"todo", coste:"gratis", badge:"ms", url:"https://learn.microsoft.com/en-us/credentials/applied-skills/defend-against-cyberthreats-with-microsoft-defender-xdr/", nota:"Detección y respuesta en entornos Microsoft 365." },
  { id:"ms-entra", t:"MS Applied Skills – Identities and access with Microsoft Entra", area:"Microsoft/Cloud", fase:1, estado:"todo", coste:"gratis", badge:"ms", url:"https://learn.microsoft.com/en-us/credentials/applied-skills/get-started-with-identities-and-access-using-microsoft-entra/", nota:"Identidad, MFA y acceso condicional." },
  { id:"ms-purview-dlp", t:"MS Applied Skills – Information protection & DLP with Purview", area:"Microsoft/Cloud", fase:1, estado:"todo", coste:"gratis", badge:"ms", url:"https://learn.microsoft.com/en-us/credentials/applied-skills/implement-information-protection-and-data-loss-prevention-by-using-microsoft-purview/", nota:"Clasificación de la información y DLP." },
  { id:"ms-secure-ai", t:"MS Applied Skills – Secure AI solutions in the cloud", area:"IA · Defensa y Cloud", fase:1, estado:"todo", coste:"gratis", badge:"ms", url:"https://learn.microsoft.com/en-us/credentials/applied-skills/secure-ai-solutions-in-the-cloud/", nota:"Prioridad para el eje ciber + IA.", aporte:"Seguridad de cargas de IA en Azure (Defender for Cloud + Foundry): base práctica de «IA segura»." },
  { id:"htb-academy-soc", t:"HTB Academy – SOC Analyst job-role path (módulos Tier 0 gratis)", area:"Práctica", fase:1, estado:"todo", coste:"gratis", badge:"propio", url:"https://academy.hackthebox.com/", nota:"Prepara el terreno para HTB CDSA en fase 2." },
  { id:"portswigger", t:"PortSwigger Web Security Academy – SQLi, XSS, CSRF, SSRF, Access control", area:"AppSec", fase:1, estado:"todo", coste:"gratis", badge:"no", url:"https://portswigger.net/web-security", nota:"Ritmo: 2–3 labs/semana. Sin badge, pero cuenta en el perfil público." },
  { id:"portswigger-llm", t:"PortSwigger – Web LLM attacks (prompt injection, excessive agency)", area:"IA · Red Team", fase:1, estado:"todo", coste:"gratis", badge:"no", url:"https://portswigger.net/web-security/llm-attacks", nota:"Red Team aplicado a IA.", aporte:"Explotación real de LLM en aplicaciones web: une tu AppSec con la IA." },
  { id:"owasp-llm", t:"OWASP Top 10 for LLM Applications + MITRE ATLAS (lectura y apuntes)", area:"IA · Gobierno y GRC", fase:1, estado:"todo", coste:"gratis", badge:"no", url:"https://genai.owasp.org/", nota:"Base teórica de seguridad en IA; enlázalo con tus marcos ISO.", aporte:"Marco de referencia de riesgos de LLM: lo citarás en auditorías y entrevistas." },
  { id:"ingles-c1", t:"Inglés C1 – Cambridge Advanced (CAE)", area:"Idiomas", fase:1, estado:"todo", coste:"pago", badge:"propio", url:"https://www.cambridgeenglish.org/exams-and-tests/advanced/", nota:"Imprescindible para remoto en Europa. 20–30 min/día, examen en 2027." },

  { id:"unir-az900", t:"AZ-900 Azure Fundamentals – curso de preparación (UNIR, ya matriculado)", area:"Microsoft/Cloud", fase:1, estado:"todo", coste:"gratis", badge:"ms", url:"https://campusvirtual.unir.net/", nota:"Ya lo tienes en el campus. El examen se puede hacer gratis con vouchers de eventos Microsoft (Virtual Training Days)." },
  { id:"unir-awscp", t:"AWS Cloud Practitioner – curso de preparación (UNIR, ya matriculado)", area:"Cloud", fase:2, estado:"todo", coste:"gratis", badge:"credly", url:"https://campusvirtual.unir.net/", nota:"Hazlo después del AZ-900. El examen es de pago (~100 $) salvo que consigas un voucher." },

  // ── FASE 2 · AÑO 2 ──────────────────────────────────
  { id:"secplus", t:"CompTIA Security+ SY0-701 (examen)", area:"Fundamentos", fase:2, estado:"todo", coste:"bonificable", badge:"credly", url:"https://www.comptia.org/certifications/security", nota:"Filtro de RRHH. Estudiar en los dominios del Excel." },
  { id:"btl1-or-cdsa", t:"BTL1 o HTB CDSA (certificación práctica Blue Team: elegir UNA)", area:"Blue Team", fase:2, estado:"todo", coste:"pago", badge:"credly", url:"https://academy.hackthebox.com/preview/certifications/htb-certified-defensive-security-analyst", nota:"CDSA si sigues en HTB Academy; BTL1 si prefieres SBT." },
  { id:"ejpt", t:"eJPT (INE) – práctica ofensiva básica", area:"Red Team", fase:2, estado:"todo", coste:"pago", badge:"credly", url:"https://ine.com/learning/certifications/internal/ejpt", nota:"Cubre la cara Red Team." },
  { id:"ms-defender-cloud", t:"MS Applied Skills – Defender for Cloud regulatory compliance", area:"Microsoft/Cloud", fase:2, estado:"todo", coste:"gratis", badge:"ms", url:"https://learn.microsoft.com/en-us/credentials/applied-skills/secure-azure-services-and-workloads-with-microsoft-defender-for-cloud-regulatory-compliance-controls/", nota:"" },
  { id:"ms-cloud-sec", t:"MS Applied Skills – Cloud security and monitoring tasks", area:"Microsoft/Cloud", fase:2, estado:"todo", coste:"gratis", badge:"ms", url:"https://learn.microsoft.com/en-us/credentials/applied-skills/get-started-with-cloud-security-and-monitoring-tasks/", nota:"" },
  { id:"ms-purview-copilot", t:"MS Applied Skills – Protect information in M365 Copilot with Purview", area:"IA · Gobierno y GRC", fase:2, estado:"todo", coste:"gratis", badge:"ms", url:"https://learn.microsoft.com/en-us/credentials/applied-skills/protect-information-in-microsoft-365-copilot-by-using-microsoft-purview/", nota:"" },
  { id:"apisec", t:"APIsec University – Certified API Security Professional", area:"AppSec", fase:2, estado:"todo", coste:"gratis", badge:"credly", url:"https://www.apisecuniversity.com/", nota:"Comprueba que sigue siendo gratuito antes de empezar." },
  { id:"iso42001", t:"ISO/IEC 42001 – Sistemas de gestión de IA (curso AENOR u otro)", area:"IA · Gobierno y GRC", fase:2, estado:"todo", coste:"bonificable", badge:"propio", url:"https://www.aenor.com/", nota:"Gobierno de la IA; complementa ISO 27001. Bonificable vía FUNDAE.", aporte:"Gestión de IA en paralelo a tu ISO 27001: perfil GRC de IA casi único en España." },
  { id:"ens-angeles", t:"CCN-CERT Ángeles – solo ENS RD 311/2022 + Análisis de riesgos + Gestión de incidentes", area:"GRC", fase:2, estado:"todo", coste:"gratis", badge:"propio", url:"https://angeles.ccn-cert.cni.es/elearning/", nota:"Recortado de 26 cursos a 3: los útiles para oposición TAI/GSI y GRC." },

  // ── FASE 3 · AÑO 3+ ─────────────────────────────────
  { id:"az500", t:"Microsoft AZ-500 (Azure Security Engineer)", area:"Microsoft/Cloud", fase:3, estado:"todo", coste:"bonificable", badge:"ms", url:"https://learn.microsoft.com/en-us/credentials/certifications/azure-security-engineer/", nota:"Prioritaria para Cloud Security." },
  { id:"cpts", t:"HTB CPTS (u OSCP si la empresa la paga)", area:"Red Team", fase:3, estado:"todo", coste:"pago", badge:"credly", url:"https://academy.hackthebox.com/preview/certifications/htb-certified-penetration-testing-specialist", nota:"" },
  { id:"aws-sec", t:"AWS Certified Security – Specialty", area:"Cloud", fase:3, estado:"todo", coste:"pago", badge:"credly", url:"https://aws.amazon.com/certification/", nota:"Solo si las ofertas que te interesan son AWS." },
  { id:"cissp", t:"CISSP", area:"GRC", fase:3, estado:"todo", coste:"bonificable", badge:"credly", url:"https://www.isc2.org/Certifications/CISSP", nota:"Requiere 5 años de experiencia; antes puedes ser Associate of ISC2." },

  // ── IA · Radar (añadidas el 16-dic-2026, agrupadas por temática) ──
  { id:"varonis-aisec", t:"Varonis – AI Security Fundamentals (≈45 min, badge + 1 CPE)", area:"IA · Fundamentos", fase:1, estado:"todo", coste:"gratis", badge:"propio", url:"https://info.varonis.com/en/course/ai-security-fundamentals", nota:"Quick win: una tarde.", aporte:"Vocabulario base de riesgos de IA; el CPE servirá cuando tengas una certificación ISC2." },
  { id:"gcp-genai", t:"Google – Introduction to Generative AI + Responsible AI (skill badges)", area:"IA · Fundamentos", fase:1, estado:"todo", coste:"gratis", badge:"credly", url:"https://www.skills.google/", nota:"Badges sin coste en Google Skills.", aporte:"Base de cómo funcionan los LLM y de IA responsable, para hablar con criterio en entrevistas." },
  { id:"lf-lfel1012", t:"Linux Foundation LFEL1012 – Secure AI/ML-Driven Software Development", area:"IA · AppSec/DevSecOps", fase:1, estado:"todo", coste:"gratis", badge:"credly", url:"https://training.linuxfoundation.org/express-learning/secure-ai-ml-driven-software-development-lfel1012/", nota:"Examen final con un 70 % para conseguir el badge de Credly.", aporte:"Uso seguro de asistentes de código con IA; refuerza tu SDLC y tu proyecto aimarkers." },
  { id:"snyk-aisec", t:"Snyk – AI Security Engineer Foundations (6 sesiones, 1 badge por sesión)", area:"IA · AppSec/DevSecOps", fase:2, estado:"todo", coste:"gratis", badge:"propio", url:"https://snyk.io/lp/ai-sec-eng-foundations/", nota:"Sesiones de media hora.", aporte:"Lado DevSecOps de la IA; complementa PortSwigger y tu auditor SAST/DAST." },
  { id:"lp-prompt-hacking", t:"Learn Prompting – Intro to Prompt Hacking (curso gratis)", area:"IA · Red Team", fase:1, estado:"todo", coste:"gratis", badge:"no", url:"https://learnprompting.org/courses/intro-to-prompt-hacking", nota:"Base antes de practicar en HackAPrompt o Gandalf.", aporte:"Técnicas de prompt injection y jailbreak: la cara Red Team de la IA." },
  { id:"ms-airt-labs", t:"Microsoft AI Red Teaming Playground Labs + PyRIT (en tu laboratorio local)", area:"IA · Red Team", fase:2, estado:"todo", coste:"gratis", badge:"no", url:"https://github.com/microsoft/AI-Red-Teaming-Playground-Labs", nota:"Docker en tu PC; ideal con Ollama.", aporte:"Proyecto de portfolio Red + Blue sobre IA; encaja con tu laboratorio de IA local." },
  { id:"ms-ai901", t:"Microsoft AI-901 Azure AI Fundamentals (sustituye a AI-900)", area:"IA · Defensa y Cloud", fase:2, estado:"todo", coste:"gratis", badge:"ms", url:"https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-fundamentals/", nota:"Examen gratis con voucher de un Virtual Training Day de Microsoft.", aporte:"Certificación oficial de IA en Azure, junto con AZ-900." },
  { id:"comptia-secai", t:"CompTIA SecAI+ (CY0-001)", area:"IA · Gobierno y GRC", fase:2, estado:"todo", coste:"bonificable", badge:"credly", url:"https://www.comptia.org/en-us/certifications/secai/", nota:"Certificación práctica (no de gestión); pedirla por FUNDAE después de Security+.", aporte:"La primera certificación de seguridad en IA orientada a técnicos: encaja de lleno con tu perfil." },
  { id:"ms-sc500", t:"Microsoft SC-500 – Cloud and AI Security Engineer Associate", area:"IA · Defensa y Cloud", fase:3, estado:"todo", coste:"bonificable", badge:"ms", url:"https://learn.microsoft.com/en-us/credentials/", nota:"Nueva (oct-2026). Valora hacerla EN LUGAR del AZ-500.", aporte:"Une Cloud Security y seguridad de IA en una sola credencial: es exactamente tu objetivo." },
  { id:"isaca-aaism", t:"ISACA AAISM – Advanced in AI Security Management", area:"IA · Gobierno y GRC", fase:3, estado:"todo", coste:"bonificable", badge:"credly", url:"https://www.isaca.org/credentialing/aaism", nota:"Requiere CISM o CISSP: va detrás del CISSP.", aporte:"Gestión de seguridad de IA; complementa ISO 27001 + ISO 42001 hacia un perfil CISO." },
  { id:"lp-airtp", t:"AIRTP+ – AI Red Teaming Professional (Learn Prompting)", area:"IA · Red Team", fase:3, estado:"todo", coste:"pago", badge:"propio", url:"https://learnprompting.org/certificates/ai-red-teaming-professional-certification", nota:"Examen práctico de 24 h. Es caro: solo si te orientas a Red Team de IA.", aporte:"Credencial específica de AI Red Teaming." },
  { id:"cllmsp-dudosa", t:"CLLMSP / CLLMSE «gratis» que circulan por LinkedIn", area:"IA · Red Team", fase:"A", estado:"parked", coste:"gratis", badge:"no", url:"https://www.linkedin.com/", nota:"Credibilidad dudosa y sin respaldo de la industria: no gastes tiempo.", aporte:"—" },

  // ── Huecos cubiertos (16-dic-2026): SIEM, Python, Linux/Windows, CTI, asignaturas ──
  { id:"ms-sentinel", t:"MS Applied Skills – Configure SIEM security operations using Microsoft Sentinel", area:"Blue Team · SIEM", fase:1, estado:"todo", coste:"gratis", badge:"ms", url:"https://learn.microsoft.com/credentials/applied-skills/configure-siem-security-operations-using-microsoft-sentinel", nota:"Laboratorio práctico: workspace, conectores, reglas analíticas y automatización. Requiere algo de KQL.", aporte:"SIEM y KQL: lo que más se pregunta en las entrevistas de Blue Team. Cierra el hueco principal." },
  { id:"splunk-free", t:"Splunk – Intro to Splunk + Using Fields + Scheduling Reports & Alerts (eLearning gratis)", area:"Blue Team · SIEM", fase:2, estado:"todo", coste:"gratis", badge:"propio", url:"https://www.splunk.com/en_us/training/free-courses/overview.html", nota:"Como alumno de la UNIR, revisa el programa Splunk Pledge (workplus.splunk.com) por si te da labs y certificación gratis.", aporte:"El segundo SIEM más pedido; con Sentinel cubres los dos mundos." },
  { id:"cisco-pe1", t:"Cisco NetAcad – Python Essentials 1 (badge Credly; prepara la PCEP)", area:"Automatización", fase:1, estado:"todo", coste:"gratis", badge:"credly", url:"https://www.netacad.com/courses/python-essentials-1", nota:"≈30 h. El examen PCEP es de pago y opcional.", aporte:"Acredita el Python que ya usas en tus labs; base para la automatización SOAR de tu stack." },
  { id:"angeles-linux", t:"CCN-CERT Ángeles – Curso básico de fundamentos Linux", area:"Sistemas", fase:1, estado:"todo", coste:"gratis", badge:"propio", url:"https://angeles.ccn-cert.cni.es/elearning/course/view.php?id=533", nota:"Recuperado de Aparcado.", aporte:"Linux es la base de cualquier puesto Blue Team o de ingeniería, y cuenta para el temario del TAI." },
  { id:"angeles-windows", t:"CCN-CERT Ángeles – Seguridad en entornos Windows (STIC)", area:"Sistemas", fase:2, estado:"todo", coste:"gratis", badge:"propio", url:"https://angeles.ccn-cert.cni.es/elearning/course/view.php?id=5", nota:"Recuperado de Aparcado.", aporte:"Hardening de Windows con criterios del CCN: útil para el ENS y en entrevistas." },
  { id:"arcx-cti101", t:"arcX – Cyber Threat Intelligence 101 (certificado FTIA)", area:"Threat Intelligence", fase:2, estado:"todo", coste:"gratis", badge:"propio", url:"https://arcx.io/courses/cyber-threat-intelligence-101", nota:"Proveedor acreditado por CREST; examen final.", aporte:"Base de CTI para tu función de ciberinteligencia proactiva y para la asignatura de APT." },
  { id:"attackiq-cti", t:"AttackIQ – Foundations of Cyber Threat Intelligence (badge Credly)", area:"Threat Intelligence", fase:2, estado:"todo", coste:"gratis", badge:"credly", url:"https://www.academy.attackiq.com/", nota:"", aporte:"CTI aplicada a MITRE ATT&CK, junto con el curso de arcX." },
  { id:"owasp-masvs", t:"OWASP MASVS/MASTG – estándar de seguridad en apps móviles (lectura y labs)", area:"Asignaturas", fase:1, estado:"todo", coste:"gratis", badge:"no", url:"https://mas.owasp.org/", nota:"Apoyo para Seguridad en Aplicaciones Móviles.", aporte:"Lleva tu asignatura al estándar real del sector: queda bien en el portfolio." },
  { id:"mitre-attack", t:"MITRE ATT&CK + ATT&CK Navigator (mapear las APT de la asignatura)", area:"Asignaturas", fase:1, estado:"todo", coste:"gratis", badge:"no", url:"https://attack.mitre.org/", nota:"Apoyo para Amenazas Persistentes Avanzadas.", aporte:"El lenguaje común de Red y Blue Team; lo usarás en Sentinel, CTI y la asignatura." },

  // ── APARCADO (no dispersarse) ────────────────────────
  { id:"isaca-csx", t:"ISACA CSX Fundamentals", area:"Fundamentos", fase:"A", estado:"parked", coste:"pago", badge:"credly", url:"https://www.isaca.org/", nota:"Se solapa con Security+." },
  { id:"isc2-cc", t:"(ISC)² CC", area:"Fundamentos", fase:"A", estado:"parked", coste:"pago", badge:"credly", url:"https://www.isc2.org/Certifications/CC", nota:"Sin examen gratis; Security+ te aporta más." },
  { id:"cisco-cyberops", t:"Cisco CyberOps Associate", area:"SOC", fase:"A", estado:"parked", coste:"pago", badge:"credly", url:"https://www.cisco.com/", nota:"Solapa con Security+ y BTL1/CDSA." },
  { id:"ceh", t:"CEH", area:"Red Team", fase:"A", estado:"parked", coste:"pago", badge:"credly", url:"https://www.eccouncil.org/", nota:"Cara y teórica; solo si la exige una licitación." },
  { id:"qualys", t:"Qualys VMDR", area:"Vulnerabilidades", fase:"A", estado:"parked", coste:"gratis", badge:"propio", url:"https://www.qualys.com/training/", nota:"Hacer solo si una oferta concreta pide Qualys." },
  { id:"autopsy", t:"Autopsy Basics", area:"DFIR", fase:"A", estado:"parked", coste:"gratis", badge:"no", url:"https://www.autopsy.com/support/training/", nota:"LetsDefend/CDSA ya cubren DFIR." },
  { id:"angeles-resto", t:"Resto de cursos de CCN-CERT Ángeles (concienciación, gamificación…; Linux y Windows ya recuperados)", area:"Concienciación", fase:"A", estado:"parked", coste:"gratis", badge:"propio", url:"https://angeles.ccn-cert.cni.es/elearning/", nota:"Útiles para concienciación, poco peso en el CV." },
];

export const TASKS = [
  { id:"credly-link", t:"Crear o enlazar el perfil de Credly y el transcript público de Microsoft Learn en LinkedIn y GitHub", hecho:false },
  { id:"gh-readme", t:"Crear el README de perfil en GitHub (z115666) con el stack y enlace a esta PWA", hecho:false },
  { id:"soc-log-filter", t:"Portfolio: publicar soc_log_filter.py (respetando las reglas de OPSEC)", hecho:false },
  { id:"db-sec-lab", t:"Portfolio: pulir el README de db-sec-lab-sql (Red + Blue) y fijarlo en el perfil", hecho:false },
];

export const PROJECTS = [
  { id:"p0", t:"cyber-roadmap – esta PWA (SDLC: CSP, sin innerHTML, import validado, versionado del service worker)", stack:"JavaScript, PWA, GitHub Pages" },
  { id:"p1", t:"soc_log_filter.py – preprocesado de logs y whitelist", stack:"Python, CSV, SOC" },
  { id:"p2", t:"Detección: reglas Sigma + KQL para Defender XDR (lab)", stack:"Sigma, KQL" },
  { id:"p3", t:"Home SIEM: Wazuh/Elastic en Docker con ataques simulados", stack:"Docker, Wazuh, Atomic Red Team" },
  { id:"p4", t:"IaC segura: Terraform + Checkov en GitHub Actions", stack:"Terraform, CI/CD, DevSecOps" },
  { id:"p5", t:"Red Team IA: banco de pruebas de prompt injection contra un LLM local", stack:"Python, LLM local, OWASP LLM" },
];

// ── UNIR · Grado en Ciberseguridad, 4.º curso, 1.er cuatrimestre (PER 16439) ──
// Calendario oficial del Grado (público). Entregas, clases e hitos personales viven en el repo privado.
export const UNIR = {
  examenes: { desde: "2027-02-15", hasta: "2027-02-28", extra: "2027-09-06" },
  repasoOficial: { desde: "2026-12-21", hasta: "2026-12-31" },
  asignaturas: [
    { id:"apt",  t:"Amenazas Persistentes Avanzadas", temas:10 },
    { id:"arq",  t:"Arquitecturas Seguras", temas:10 },
    { id:"mov",  t:"Seguridad en Aplicaciones Móviles", temas:10 },
    { id:"bbdd", t:"Seguridad en BBDD, Blockchain y Big Data", temas:10 },
    { id:"wifi", t:"Seguridad en Comunicaciones Inalámbricas", temas:10 },
  ],
  entregas: [],   // privadas: se cargan desde el repositorio de datos
  clases: [],     // privadas
  clasesFechadas: [], tests: [], eventos: [],   // privados: sincronizados desde el iCal de Moodle por GitHub Actions
  hitos: [],      // privados
};

// ── Oposición TAI (C1, AGE) ──
export const TAI = {
  convocatoria: "BOE 26-nov-2026 · 1.103 plazas de ingreso libre",
  examen: null,            // Pon la fecha cuando salga en BOE ("AAAA-MM-DD"). La convocatoria anterior se examinó en mayo.
  temas: 34,               // Programa oficial, Anexo V (BOE-A-2026-24839): I 9 · II 6 · III 9 · IV 10
  app: "https://z115666.github.io/simulador-tai/",
  testDiario: 25,
};
export const TAI_TEMAS = [{"b": "I", "t": 1, "tit": "La Constitución Española de 1978"}, {"b": "I", "t": 2, "tit": "Cortes Generales y Tribunal Constitucional"}, {"b": "I", "t": 3, "tit": "El Gobierno y la Administración"}, {"b": "I", "t": 4, "tit": "TREBEP, transparencia y Agenda 2030"}, {"b": "I", "t": 5, "tit": "Igualdad, violencia de género, LGTBI y discapacidad"}, {"b": "I", "t": 6, "tit": "Sociedad de la información, firma electrónica y DNIe"}, {"b": "I", "t": 7, "tit": "Protección de datos, derechos digitales e IA"}, {"b": "I", "t": 8, "tit": "Acceso electrónico, ENS e interoperabilidad"}, {"b": "I", "t": 9, "tit": "Sedes, identificación e infraestructuras comunes"}, {"b": "II", "t": 1, "tit": "Informática básica y arquitectura de equipos"}, {"b": "II", "t": 2, "tit": "Periféricos, impresión y almacenamiento"}, {"b": "II", "t": 3, "tit": "Estructuras de datos, ficheros y algoritmos"}, {"b": "II", "t": 4, "tit": "Sistemas operativos"}, {"b": "II", "t": 5, "tit": "Sistemas de gestión de bases de datos"}, {"b": "II", "t": 6, "tit": "Inteligencia artificial e inteligencia de negocio"}, {"b": "III", "t": 1, "tit": "Modelado de datos y normalización"}, {"b": "III", "t": 2, "tit": "Lenguajes de programación"}, {"b": "III", "t": 3, "tit": "SQL, procedimientos, eventos y disparadores"}, {"b": "III", "t": 4, "tit": "Orientación a objetos, patrones y UML"}, {"b": "III", "t": 5, "tit": "Java EE / Jakarta EE y .NET"}, {"b": "III", "t": 6, "tit": "Cliente/servidor, multicapa y servicios web"}, {"b": "III", "t": 7, "tit": "Aplicaciones web front-end y servidor"}, {"b": "III", "t": 8, "tit": "Accesibilidad, usabilidad y seguridad en el desarrollo"}, {"b": "III", "t": 9, "tit": "Repositorios, metodologías e integración continua"}, {"b": "IV", "t": 1, "tit": "Administración del sistema operativo"}, {"b": "IV", "t": 2, "tit": "Administración de BBDD, almacenamiento y virtualización"}, {"b": "IV", "t": 3, "tit": "Correo, contenedores, microservicios y cloud"}, {"b": "IV", "t": 4, "tit": "Administración de redes de área local"}, {"b": "IV", "t": 5, "tit": "Seguridad de los sistemas de información"}, {"b": "IV", "t": 6, "tit": "Comunicaciones y redes móviles"}, {"b": "IV", "t": 7, "tit": "Modelos TCP/IP y OSI"}, {"b": "IV", "t": 8, "tit": "Internet, HTTP, HTTPS y SSL/TLS"}, {"b": "IV", "t": 9, "tit": "Seguridad perimetral, acceso remoto y VPN"}, {"b": "IV", "t": 10, "tit": "Redes locales: tipología e interconexión"}];
