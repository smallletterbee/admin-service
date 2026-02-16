import adminRepository from '../repositories/admin-repository';
import { AdminConfig } from '../types/admin-types';

export class ConfigService {
  async getGameRTPSettings(): Promise<AdminConfig | null> {
    return await adminRepository.getConfig('game_rtp_settings');
  }

  async updateGameRTPSettings(
    settings: Record<string, unknown>,
    adminId: string
  ): Promise<AdminConfig> {
    return await adminRepository.upsertConfig('game_rtp_settings', settings, adminId);
  }

  async getFeatureToggles(): Promise<AdminConfig | null> {
    return await adminRepository.getConfig('feature_toggles');
  }

  async updateFeatureToggles(
    toggles: Record<string, unknown>,
    adminId: string
  ): Promise<AdminConfig> {
    return await adminRepository.upsertConfig('feature_toggles', toggles, adminId);
  }

  async getPromotionSettings(): Promise<AdminConfig | null> {
    return await adminRepository.getConfig('promotion_settings');
  }

  async updatePromotionSettings(
    settings: Record<string, unknown>,
    adminId: string
  ): Promise<AdminConfig> {
    return await adminRepository.upsertConfig('promotion_settings', settings, adminId);
  }

  async getAllConfigs(): Promise<AdminConfig[]> {
    const rtpSettings = await this.getGameRTPSettings();
    const featureToggles = await this.getFeatureToggles();
    const promotionSettings = await this.getPromotionSettings();

    const configs: AdminConfig[] = [];
    if (rtpSettings) configs.push(rtpSettings);
    if (featureToggles) configs.push(featureToggles);
    if (promotionSettings) configs.push(promotionSettings);

    return configs;
  }
}

export default new ConfigService();
