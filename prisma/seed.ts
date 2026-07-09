import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const prisma = new PrismaClient();

const SYMPTOMS = [
  'Fever',
  'Cough',
  'Sore throat',
  'Runny nose',
  'Congestion',
  'Headache',
  'Muscle aches',
  'Fatigue',
  'Shortness of breath',
  'Loss of taste or smell',
  'Nausea',
  'Vomiting',
  'Diarrhea',
  'Abdominal pain',
  'Loss of appetite',
  'Dysuria (painful urination)',
  'Urinary frequency',
  'Sneezing',
  'Itchy eyes',
  'Wheezing',
  'Chest tightness',
  'Increased thirst',
  'Frequent urination (polyuria)',
  'Blurry vision',
  'Dizziness',
  'High blood pressure',
  'Chills',
  'Body aches',
  'Sweating',
  'Joint pain',
  'Rash'
];

interface DiseaseDetails {
  description: string;
  precautions: string[];
  symptoms: string[];
}

const DISEASE_DETAILS: Record<string, DiseaseDetails> = {
  'Common Cold': {
    description: 'A viral infection of your nose and throat (upper respiratory tract).',
    precautions: ['Rest and sleep', 'Drink plenty of fluids', 'Gargle with warm salt water'],
    symptoms: ['Runny nose', 'Congestion', 'Cough', 'Sore throat', 'Sneezing', 'Fatigue', 'Body aches']
  },
  'Influenza (Flu)': {
    description: 'A common viral infection that can be severe, especially in high-risk groups.',
    precautions: ['Stay home and rest', 'Take over-the-counter pain relievers', 'Drink plenty of water and clear broths'],
    symptoms: ['Fever', 'Cough', 'Sore throat', 'Muscle aches', 'Fatigue', 'Chills', 'Body aches', 'Sweating', 'Headache']
  },
  'Pneumonia': {
    description: 'An infection that inflames the air sacs in one or both lungs, which may fill with fluid.',
    precautions: ['Complete full course of prescribed antibiotics', 'Get plenty of bed rest', 'Avoid smoking or secondhand smoke'],
    symptoms: ['Fever', 'Cough', 'Shortness of breath', 'Fatigue', 'Chest tightness', 'Chills']
  },
  'Covid-19': {
    description: 'An infectious disease caused by the SARS-CoV-2 virus, affecting the respiratory system.',
    precautions: ['Isolate from others', 'Monitor blood oxygen levels', 'Stay hydrated and get rest'],
    symptoms: ['Fever', 'Cough', 'Shortness of breath', 'Loss of taste or smell', 'Fatigue', 'Muscle aches', 'Sore throat', 'Headache']
  },
  'Strep Throat': {
    description: 'A bacterial infection that causes inflammation and pain in the throat.',
    precautions: ['Take prescribed antibiotics', 'Drink warm liquids', 'Use throat lozenges'],
    symptoms: ['Sore throat', 'Fever', 'Headache', 'Nausea', 'Vomiting']
  },
  'Migraine': {
    description: 'A neurological condition that can cause intense, throbbing headaches and sensory sensitivity.',
    precautions: ['Rest in a dark, quiet room', 'Apply a cold compress to your head', 'Avoid known sensory triggers like bright lights'],
    symptoms: ['Headache', 'Nausea', 'Vomiting', 'Blurry vision', 'Dizziness']
  },
  'Tension Headache': {
    description: "A mild to moderate pain in your head that's often described as feeling like a tight band around your head.",
    precautions: ['Apply heat or ice pack', 'Practice relaxation techniques', 'Improve posture'],
    symptoms: ['Headache', 'Muscle aches', 'Fatigue']
  },
  'Food Poisoning': {
    description: 'Illness caused by consuming contaminated food, leading to rapid gastrointestinal distress.',
    precautions: ['Drink oral rehydration solutions', 'Avoid solid food until vomiting stops', 'Eat bland foods like crackers or rice'],
    symptoms: ['Nausea', 'Vomiting', 'Diarrhea', 'Abdominal pain', 'Loss of appetite', 'Fever']
  },
  'Gastroenteritis (Stomach Flu)': {
    description: 'An intestinal infection marked by watery diarrhea, abdominal cramps, nausea or vomiting, and sometimes fever.',
    precautions: ['Sip small amounts of water or sports drinks', 'Avoid dairy, caffeine, and alcohol', 'Rest to recover lost energy'],
    symptoms: ['Nausea', 'Vomiting', 'Diarrhea', 'Abdominal pain', 'Fever', 'Headache', 'Muscle aches']
  },
  'Urinary Tract Infection (UTI)': {
    description: 'An infection in any part of your urinary system — your kidneys, ureters, bladder and urethra.',
    precautions: ['Drink plenty of water to flush bacteria', 'Avoid caffeine and alcohol', 'Use a heating pad for abdominal discomfort'],
    symptoms: ['Dysuria (painful urination)', 'Urinary frequency', 'Abdominal pain', 'Fever']
  },
  'Asthma': {
    description: 'A condition in which your airways narrow and swell and may produce extra mucus, causing breathing difficulty.',
    precautions: ['Use your quick-relief inhaler as prescribed', 'Avoid asthma triggers like dust or smoke', 'Monitor peak flow readings'],
    symptoms: ['Cough', 'Shortness of breath', 'Wheezing', 'Chest tightness']
  },
  'Allergic Rhinitis (Allergies)': {
    description: 'An allergic response causing itchy, watery eyes, sneezing, and nasal congestion.',
    precautions: ['Avoid exposure to known allergens (pollen, dust)', 'Take over-the-counter antihistamines', 'Use a saline nasal spray'],
    symptoms: ['Runny nose', 'Congestion', 'Sneezing', 'Itchy eyes', 'Sore throat']
  },
  'Diabetes (Type 2)': {
    description: 'A chronic condition that affects the way your body metabolizes sugar (glucose).',
    precautions: ['Monitor blood glucose levels regularly', 'Follow a low-glycemic, balanced diet', 'Engage in regular physical activity'],
    symptoms: ['Increased thirst', 'Frequent urination (polyuria)', 'Fatigue', 'Blurry vision', 'Dizziness']
  },
  'Hypertension (High Blood Pressure)': {
    description: 'A common condition in which the long-term force of the blood against your artery walls is high enough that it may cause health problems.',
    precautions: ['Reduce sodium intake', 'Exercise regularly', 'Take prescribed blood pressure medications consistently'],
    symptoms: ['Headache', 'Blurry vision', 'Dizziness', 'High blood pressure']
  },
  'Appendicitis': {
    description: 'An inflammation of the appendix, representing a surgical emergency.',
    precautions: ['Seek immediate emergency medical care', 'Do not eat or drink anything until evaluated', 'Do not use laxatives or heating pads'],
    symptoms: ['Abdominal pain', 'Nausea', 'Vomiting', 'Fever', 'Loss of appetite']
  },
  'Malaria': {
    description: 'A life-threatening disease caused by parasites transmitted through the bites of infected female Anopheles mosquitoes.',
    precautions: ['Take prescribed antimalarial medications', 'Use insect repellent and mosquito nets', 'Wear protective long-sleeve clothing'],
    symptoms: ['Fever', 'Chills', 'Sweating', 'Headache', 'Muscle aches', 'Fatigue']
  },
  'Dengue Fever': {
    description: 'A painful, debilitating mosquito-borne viral disease occurring in tropical and subtropical areas.',
    precautions: ['Stay hydrated', 'Take paracetamol for pain (avoid aspirin/ibuprofen)', 'Rest and prevent further mosquito bites'],
    symptoms: ['Fever', 'Joint pain', 'Headache', 'Muscle aches', 'Rash', 'Fatigue']
  },
  'Anemia': {
    description: 'A condition in which the blood doesn\'t have enough healthy red blood cells, leading to reduced oxygen flow.',
    precautions: ['Eat iron-rich foods (spinach, red meat)', 'Take iron or vitamin B12 supplements as advised', 'Get regular blood tests'],
    symptoms: ['Fatigue', 'Dizziness', 'Headache', 'Shortness of breath']
  }
};

async function main() {
  console.log('Starting seed upgrades...');

  // 1. Seed Symptoms
  console.log('Seeding symptoms...');
  const symptomRecords: Record<string, any> = {};
  for (const name of SYMPTOMS) {
    const record = await prisma.symptom.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    symptomRecords[name] = record;
  }

  // 2. Seed Diseases and connect Symptoms
  console.log('Seeding diseases and connections...');
  const mapping: Record<string, string[]> = {};
  for (const [diseaseName, details] of Object.entries(DISEASE_DETAILS)) {
    const connections = details.symptoms.map(name => ({ id: symptomRecords[name].id }));
    mapping[diseaseName] = details.symptoms;
    
    await prisma.disease.upsert({
      where: { name: diseaseName },
      update: {
        description: details.description,
        precautions: details.precautions,
        symptoms: {
          set: connections,
        },
      },
      create: {
        name: diseaseName,
        description: details.description,
        precautions: details.precautions,
        symptoms: {
          connect: connections,
        },
      },
    });
  }

  // 3. Seed Default Admin User
  console.log('Seeding admin user...');
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const nodeEnv = process.env.NODE_ENV || 'development';

  let emailToUse = '';
  let passwordToUse = '';

  if (nodeEnv === 'production') {
    if (!adminEmail || !adminPassword) {
      throw new Error('SEED ERROR: ADMIN_EMAIL and ADMIN_PASSWORD environment variables must be defined in production!');
    }
    emailToUse = adminEmail;
    passwordToUse = adminPassword;
  } else {
    emailToUse = adminEmail || 'admin@pathopredict.com';
    passwordToUse = adminPassword || 'admin123';
  }

  const adminPasswordHash = await bcrypt.hash(passwordToUse, 10);
  
  await prisma.user.upsert({
    where: { email: emailToUse },
    update: {
      role: 'ADMIN',
      isVerified: true
    },
    create: {
      email: emailToUse,
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      isVerified: true
    }
  });


  // 4. Save metadata maps to ml-service/data
  const mlDataDir = path.join(__dirname, '../ml-service/data');
  if (!fs.existsSync(mlDataDir)) {
    fs.mkdirSync(mlDataDir, { recursive: true });
  }
  
  fs.writeFileSync(
    path.join(mlDataDir, 'symptom_disease_map.json'),
    JSON.stringify(mapping, null, 2)
  );

  // Write full details for Python use as well
  fs.writeFileSync(
    path.join(mlDataDir, 'disease_details.json'),
    JSON.stringify(DISEASE_DETAILS, null, 2)
  );

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
