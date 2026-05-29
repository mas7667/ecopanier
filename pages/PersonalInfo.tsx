import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext } from '../context/AppContext';
import { translations } from '../i18n/translations';
import { supabase } from '../services/supabaseClient';

interface PersonalInfoProps {
  onBack: () => void;
}

const PersonalInfo: React.FC<PersonalInfoProps> = ({ onBack }) => {
  const { isDarkMode, language } = useAppContext();
  const t = translations[language];
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [userId, setUserId] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      setUserId(user.id);
      setEmail(user.email ?? '');
      setFullName(user.user_metadata?.full_name ?? '');

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, phone')
        .eq('id', user.id)
        .single();

      if (profile) {
        if (profile.full_name) setFullName(profile.full_name);
        setPhone(profile.phone ?? '');
      }
    } catch (err) {
      console.warn('[PersonalInfo] Erreur chargement profil:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!fullName.trim()) {
      Alert.alert(t.errorTitle, t.nameRequired);
      return;
    }
    setSaving(true);
    try {
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({ id: userId, full_name: fullName.trim(), phone: phone.trim() });

      if (profileError) throw profileError;

      const currentEmail = (await supabase.auth.getUser()).data.user?.email;
      if (email.trim() && email.trim() !== currentEmail) {
        const { error: emailError } = await supabase.auth.updateUser({ email: email.trim() });
        if (emailError) throw emailError;
      }

      Alert.alert('Succès', 'Vos informations ont été mises à jour');
      setIsEditing(false);
    } catch (err: any) {
      Alert.alert(t.errorTitle, err.message ?? 'Impossible de sauvegarder.');
    } finally {
      setSaving(false);
    }
  };

  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('') || '?';

  return (
    <View style={[styles.container, isDarkMode && styles.darkContainer]}>
      <View style={[styles.header, isDarkMode && styles.darkHeader]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={isDarkMode ? '#fff' : '#111827'} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, isDarkMode && styles.darkText]}>{t.personalInfo}</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#00C8B4" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={[styles.avatarSection, isDarkMode && styles.darkAvatarSection]}>
            <View style={[styles.avatar, isDarkMode && styles.darkAvatar]}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <Text style={[styles.profileName, isDarkMode && styles.darkText]}>{fullName || '—'}</Text>
            <Text style={[styles.profileEmail, isDarkMode && styles.darkProfileEmail]}>{email}</Text>
          </View>

          <View style={[styles.section, isDarkMode && styles.darkSection]}>
            <View style={[styles.card, isDarkMode && styles.darkCard]}>
              <View style={styles.infoRow}>
                <View style={styles.iconWrapper}>
                  <Ionicons name="person" size={20} color="#00C8B4" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={[styles.label, isDarkMode && styles.darkLabel]}>{t.fullName}</Text>
                  {isEditing ? (
                    <TextInput
                      style={[styles.input, isDarkMode && styles.darkInput]}
                      value={fullName}
                      onChangeText={setFullName}
                      placeholder={t.fullName}
                      placeholderTextColor="#9ca3af"
                    />
                  ) : (
                    <Text style={[styles.value, isDarkMode && styles.darkValue]}>{fullName || '—'}</Text>
                  )}
                </View>
              </View>

              <View style={[styles.divider, isDarkMode && styles.darkDivider]} />

              <View style={styles.infoRow}>
                <View style={styles.iconWrapper}>
                  <Ionicons name="mail" size={20} color="#3b82f6" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={[styles.label, isDarkMode && styles.darkLabel]}>{t.email}</Text>
                  {isEditing ? (
                    <TextInput
                      style={[styles.input, isDarkMode && styles.darkInput]}
                      value={email}
                      onChangeText={setEmail}
                      placeholder={t.email}
                      placeholderTextColor="#9ca3af"
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  ) : (
                    <Text style={[styles.value, isDarkMode && styles.darkValue]}>{email || '—'}</Text>
                  )}
                </View>
              </View>

              <View style={[styles.divider, isDarkMode && styles.darkDivider]} />

              <View style={styles.infoRow}>
                <View style={styles.iconWrapper}>
                  <Ionicons name="call" size={20} color="#f59e0b" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={[styles.label, isDarkMode && styles.darkLabel]}>{t.phone}</Text>
                  {isEditing ? (
                    <TextInput
                      style={[styles.input, isDarkMode && styles.darkInput]}
                      value={phone}
                      onChangeText={setPhone}
                      placeholder={t.phone}
                      placeholderTextColor="#9ca3af"
                      keyboardType="phone-pad"
                    />
                  ) : (
                    <Text style={[styles.value, isDarkMode && styles.darkValue]}>{phone || '—'}</Text>
                  )}
                </View>
              </View>
            </View>
          </View>

          {isEditing ? (
            <TouchableOpacity
              style={[styles.saveButton, saving && { opacity: 0.6 }]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="checkmark" size={18} color="#fff" />
                  <Text style={styles.saveButtonText}>{t.saveChanges}</Text>
                </>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.editButton} onPress={() => setIsEditing(true)}>
              <Ionicons name="create-outline" size={18} color="#fff" />
              <Text style={styles.editButtonText}>{t.editProfile}</Text>
            </TouchableOpacity>
          )}

          <View style={[styles.infoBox, isDarkMode && styles.darkInfoBox]}>
            <Text style={[styles.infoBoxTitle, isDarkMode && styles.darkText]}>{t.accountInfo}</Text>
            <Text style={[styles.infoBoxDesc, isDarkMode && styles.darkInfoBoxDesc]}>{t.accountInfoDesc}</Text>
          </View>
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  darkContainer: { backgroundColor: '#111827' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f3f4f6',
  },
  darkHeader: { backgroundColor: '#1f2937', borderBottomColor: '#374151' },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  darkText: { color: '#fff' },
  content: { padding: 16, paddingBottom: 80 },
  avatarSection: { alignItems: 'center', marginBottom: 24, paddingVertical: 20 },
  darkAvatarSection: { backgroundColor: '#1f2937', borderRadius: 12 },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#00C8B4', alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  darkAvatar: { backgroundColor: '#00C8B4' },
  avatarText: { fontSize: 28, fontWeight: '700', color: '#fff' },
  profileName: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 4 },
  profileEmail: { fontSize: 12, color: '#9ca3af' },
  darkProfileEmail: { color: '#9ca3af' },
  section: { marginBottom: 20 },
  darkSection: { backgroundColor: '#111827' },
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 2, elevation: 2,
  },
  darkCard: { backgroundColor: '#1f2937', shadowOpacity: 0.3 },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  iconWrapper: {
    width: 40, height: 40, borderRadius: 8, backgroundColor: '#f3f4f6',
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  infoContent: { flex: 1 },
  label: { fontSize: 12, fontWeight: '600', color: '#6b7280', marginBottom: 4 },
  darkLabel: { color: '#9ca3af' },
  value: { fontSize: 15, fontWeight: '600', color: '#111827' },
  darkValue: { color: '#fff' },
  input: { fontSize: 15, color: '#111827', borderBottomWidth: 2, borderBottomColor: '#00C8B4', paddingVertical: 4 },
  darkInput: { color: '#fff', borderBottomColor: '#00C8B4' },
  divider: { height: 1, backgroundColor: '#e5e7eb', marginVertical: 8 },
  darkDivider: { backgroundColor: '#374151' },
  editButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#00C8B4', paddingVertical: 12, borderRadius: 8, marginBottom: 16,
  },
  editButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  saveButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#10b981', paddingVertical: 12, borderRadius: 8, marginBottom: 16,
  },
  saveButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  infoBox: {
    backgroundColor: '#f3f4f6', borderLeftWidth: 4,
    borderLeftColor: '#00C8B4', padding: 12, borderRadius: 8,
  },
  darkInfoBox: { backgroundColor: '#1f2937', borderLeftColor: '#00C8B4' },
  infoBoxTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 4 },
  infoBoxDesc: { fontSize: 12, color: '#6b7280', lineHeight: 18 },
  darkInfoBoxDesc: { color: '#d1d5db' },
});

export default PersonalInfo;
