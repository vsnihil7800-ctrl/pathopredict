import { Request, Response } from 'express';
import axios from 'axios';
import { prisma } from '../utils/prisma';
import { config } from '../config';

export const getAdminStatsAndMetrics = async (req: Request, res: Response) => {
  try {
    // 1. Query database counts
    const usersCount = await prisma.user.count();
    const predictionsCount = await prisma.prediction.count();
    const symptomsCount = await prisma.symptom.count();
    const diseasesCount = await prisma.disease.count();

    // 2. Fetch metrics from DB if available
    const dbMetrics = await prisma.modelMetrics.findMany();
    let mlMetrics: Record<string, any> = {};

    if (dbMetrics.length > 0) {
      dbMetrics.forEach((m) => {
        const matrixData = m.confusionMatrix as any;
        mlMetrics[m.modelName] = {
          accuracy: m.accuracy,
          precision: m.precision,
          recall: m.recall,
          f1Score: m.f1Score,
          confusionMatrix: {
            classes: matrixData.classes,
            matrix: matrixData.matrix,
          },
          rocCurve: matrixData.rocCurve || [],
        };
      });
    } else {
      // Fallback to fetch from ML service directly if db is unpopulated
      try {
        const mlResponse = await axios.get(`${config.mlServiceUrl}/metrics`);
        mlMetrics = mlResponse.data.metrics || mlResponse.data || {};
      } catch (mlErr: any) {
        console.error('Failed to fetch metrics from ML service:', mlErr.message);
      }
    }

    return res.status(200).json({
      stats: {
        usersCount,
        predictionsCount,
        symptomsCount,
        diseasesCount,
      },
      mlMetrics,
    });
  } catch (error) {
    console.error('Get admin stats error:', error);
    return res.status(500).json({ error: 'Internal server error fetching admin stats' });
  }
};

export const triggerModelRetrain = async (req: Request, res: Response) => {
  try {
    // 1. Fetch fresh symptoms-diseases relation mappings from database
    const diseases = await prisma.disease.findMany({
      include: {
        symptoms: {
          select: { name: true }
        }
      }
    });

    const mapping: Record<string, string[]> = {};
    const details: Record<string, any> = {};

    diseases.forEach((d) => {
      const symptomNames = d.symptoms.map(s => s.name);
      mapping[d.name] = symptomNames;
      details[d.name] = {
        description: d.description,
        precautions: d.precautions,
        symptoms: symptomNames
      };
    });

    // 2. Call ML service retrain synchronously, passing the fresh database mappings
    const mlResponse = await axios.post(`${config.mlServiceUrl}/retrain`, {
      mapping,
      details
    });

    const mlMetrics = mlResponse.data.metrics; // Dictionary of model metrics

    // 3. Save/Upsert the new metrics & matrices inside ModelMetrics database table
    for (const [modelName, stats] of Object.entries(mlMetrics)) {
      const s = stats as any;
      await prisma.modelMetrics.upsert({
        where: { modelName },
        update: {
          accuracy: s.accuracy,
          precision: s.precision,
          recall: s.recall,
          f1Score: s.f1Score,
          confusionMatrix: {
            classes: s.confusionMatrix.classes,
            matrix: s.confusionMatrix.matrix,
            rocCurve: s.rocCurve || [],
          },
          isActive: modelName === 'Random Forest'
        },
        create: {
          modelName,
          accuracy: s.accuracy,
          precision: s.precision,
          recall: s.recall,
          f1Score: s.f1Score,
          confusionMatrix: {
            classes: s.confusionMatrix.classes,
            matrix: s.confusionMatrix.matrix,
            rocCurve: s.rocCurve || [],
          },
          isActive: modelName === 'Random Forest'
        }
      });
    }

    return res.status(200).json({
      message: mlResponse.data.message || 'Models successfully retrained and database metrics updated.',
    });
  } catch (error: any) {
    console.error('Retrain ML models pipeline error:', error.response?.data || error.message);
    return res.status(502).json({
      error: 'ML service retrain pipeline failed. Verify it is running.',
    });
  }
};

export const listAllUsers = async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        isVerified: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.status(200).json({ users });
  } catch (error) {
    console.error('List users error:', error);
    return res.status(500).json({ error: 'Internal server error listing users' });
  }
};

export const updateUserRole = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (role !== 'USER' && role !== 'ADMIN') {
      return res.status(400).json({ error: 'Invalid role value. Must be USER or ADMIN.' });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        email: true,
        role: true,
      },
    });

    return res.status(200).json({
      message: 'User role successfully updated',
      user: updatedUser,
    });
  } catch (error) {
    console.error('Update user role error:', error);
    return res.status(500).json({ error: 'Internal server error updating user role' });
  }
};
