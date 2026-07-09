import { Request, Response } from 'express';
import { z } from 'zod';
import axios from 'axios';
import { prisma } from '../utils/prisma';
import { config } from '../config';
import { AuthenticatedRequest } from '../middleware/auth';

export const createPredictionSchema = z.object({
  body: z.object({
    symptoms: z.array(z.string().min(1, 'Symptom name cannot be empty')).min(1, 'At least one symptom must be provided'),
    age: z.number().int().min(1, 'Age must be at least 1').max(120, 'Age cannot exceed 120'),
    gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
    severity: z.number().int().min(1).max(10),
    duration: z.number().int().min(1, 'Duration must be at least 1 day').max(365, 'Duration cannot exceed 365 days'),
    modelName: z.string().optional(),
  }),
});

export const createPrediction = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { symptoms, age, gender, severity, duration, modelName } = req.body;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Call ML service with clinical vectors
    let mlResponse;
    try {
      mlResponse = await axios.post(`${config.mlServiceUrl}/predict`, {
        symptoms,
        age,
        gender,
        severity,
        duration,
        model_name: modelName || "Random Forest",
      }, {
        timeout: 60000,
      });
    } catch (mlErr: any) {
      console.error('Failed to communicate with ML service:', mlErr.message);
      return res.status(502).json({ 
        error: 'Machine Learning service is currently unavailable. Please ensure it is running.' 
      });
    }

    const { results, explanation, model_used } = mlResponse.data;

    // Save prediction to database
    const prediction = await prisma.prediction.create({
      data: {
        userId,
        symptoms,
        age,
        gender,
        severity,
        duration,
        results,
        explanation,
        modelUsed: model_used,
      },
    });

    return res.status(201).json({ prediction });
  } catch (error) {
    console.error('Create prediction error:', error);
    return res.status(500).json({ error: 'Internal server error creating prediction' });
  }
};

export const getPredictions = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const predictions = await prisma.prediction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({ predictions });
  } catch (error) {
    console.error('Get predictions error:', error);
    return res.status(500).json({ error: 'Internal server error fetching prediction history' });
  }
};

export const getSymptoms = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const symptoms = await prisma.symptom.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    return res.status(200).json({ symptoms });
  } catch (error) {
    console.error('Get symptoms error:', error);
    return res.status(500).json({ error: 'Internal server error fetching symptoms list' });
  }
};

export const getDiseaseDetails = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name } = req.params;
    
    const disease = await prisma.disease.findUnique({
      where: { name },
      include: {
        symptoms: {
          select: { name: true }
        }
      }
    });

    if (!disease) {
      return res.status(404).json({ error: 'Disease details not found' });
    }

    return res.status(200).json({ disease });
  } catch (error) {
    console.error('Get disease details error:', error);
    return res.status(500).json({ error: 'Internal server error fetching disease details' });
  }
};
