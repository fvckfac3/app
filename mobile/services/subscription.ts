import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8001';

export interface SubscriptionPackage {
  id: string;
  name: string;
  amount: number;
  currency: string;
  interval: 'month' | 'year';
  trial_days: number;
  features: string[];
}

export interface SubscriptionStatus {
  is_premium: boolean;
  plan?: string;
  expires_at?: string;
  is_trial: boolean;
  trial_ends_at?: string;
  usage: {
    assessments_used?: number;
    assessments_limit?: number;
    assessments_remaining?: number;
    ai_insights_used?: number;
    ai_insights_limit?: number;
    ai_insights_remaining?: number;
    unlimited?: boolean;
  };
}

export interface CheckoutSession {
  url: string;
  session_id: string;
}

export interface PaymentStatus {
  status: string;
  payment_status: string;
  subscription_created: boolean;
}

class SubscriptionService {
  private userId: string | null = null;

  async setUserId(userId: string) {
    this.userId = userId;
    await AsyncStorage.setItem('userId', userId);
  }

  async getUserId(): Promise<string | null> {
    if (!this.userId) {
      this.userId = await AsyncStorage.getItem('userId');
    }
    return this.userId;
  }

  async getPackages(): Promise<SubscriptionPackage[]> {
    try {
      const response = await fetch(`${API_URL}/api/subscription/packages`);
      if (!response.ok) {
        throw new Error('Failed to fetch packages');
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching packages:', error);
      Alert.alert('Error', 'Failed to load subscription plans');
      return [];
    }
  }

  async createCheckoutSession(packageId: string): Promise<CheckoutSession | null> {
    try {
      const userId = await this.getUserId();
      if (!userId) {
        Alert.alert('Error', 'Please log in to subscribe');
        return null;
      }

      // Get origin URL from environment or construct it
      const originUrl = API_URL.replace('/api', '');

      const response = await fetch(`${API_URL}/api/subscription/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-ID': userId,
        },
        body: JSON.stringify({
          package_id: packageId,
          origin_url: originUrl,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating checkout:', error);
      Alert.alert('Error', 'Failed to start checkout process');
      return null;
    }
  }

  async getPaymentStatus(sessionId: string): Promise<PaymentStatus | null> {
    try {
      const response = await fetch(`${API_URL}/api/subscription/status/${sessionId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch payment status');
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching payment status:', error);
      return null;
    }
  }

  async getUserSubscription(): Promise<SubscriptionStatus | null> {
    try {
      const userId = await this.getUserId();
      if (!userId) {
        return {
          is_premium: false,
          is_trial: false,
          usage: {
            assessments_limit: 1,
            assessments_remaining: 1,
            ai_insights_limit: 5,
            ai_insights_remaining: 5,
          },
        };
      }

      const response = await fetch(`${API_URL}/api/subscription/user/${userId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch subscription');
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching subscription:', error);
      return null;
    }
  }

  async pollPaymentStatus(
    sessionId: string,
    maxAttempts: number = 10,
    interval: number = 2000
  ): Promise<boolean> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const status = await this.getPaymentStatus(sessionId);

      if (status?.payment_status === 'paid') {
        return true;
      }

      if (status?.status === 'expired') {
        return false;
      }

      // Wait before next attempt
      await new Promise(resolve => setTimeout(resolve, interval));
    }

    return false;
  }
}

export default new SubscriptionService();
