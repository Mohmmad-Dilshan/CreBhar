import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Camera, FileText, Plus, Share2, Trash2, User } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { AppHeader, ConfirmSheet } from '@/components/ui';
import { useI18n } from '@/core/i18n';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';
import { createA4PdfFile, fileUriToDataUrl, shareLocalFile } from '@/core/utils/printPdf';
import {
  buildQuickShareText,
  useProfileStore,
  type ProfileField,
  type UserProfile,
} from '@/features/profile';
import { buildProfileCardA4Html, listEducationEntries } from '@/features/vault';

interface ProfileFormProps {
  initialProfile: UserProfile;
  fields: ProfileField[];
}

function ProfileFormInner({ initialProfile, fields }: ProfileFormProps) {
  const { colors } = useTheme();
  const saveProfile = useProfileStore((s) => s.saveProfile);
  const updatePhoto = useProfileStore((s) => s.updatePhoto);
  const addField = useProfileStore((s) => s.addField);
  const deleteField = useProfileStore((s) => s.deleteField);
  const error = useProfileStore((s) => s.error);
  const clearError = useProfileStore((s) => s.clearError);

  const [name, setName] = useState(initialProfile.name);
  const [dob, setDob] = useState(initialProfile.dob ?? '');
  const [phone, setPhone] = useState(initialProfile.phone ?? '');
  const [email, setEmail] = useState(initialProfile.email ?? '');
  const [bloodGroup, setBloodGroup] = useState(initialProfile.bloodGroup ?? '');
  const [addressCurr, setAddressCurr] = useState(initialProfile.addressCurr ?? '');
  const [addressPerm, setAddressPerm] = useState(initialProfile.addressPerm ?? '');
  const [emergencyName, setEmergencyName] = useState(initialProfile.emergencyName ?? '');
  const [emergencyPhone, setEmergencyPhone] = useState(initialProfile.emergencyPhone ?? '');
  const [githubUrl, setGithubUrl] = useState(initialProfile.githubUrl ?? '');
  const [linkedinUrl, setLinkedinUrl] = useState(initialProfile.linkedinUrl ?? '');
  const [portfolioUrl, setPortfolioUrl] = useState(initialProfile.portfolioUrl ?? '');

  const [fieldKey, setFieldKey] = useState('');
  const [fieldVal, setFieldVal] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [pendingDeleteFieldId, setPendingDeleteFieldId] = useState<number | null>(null);

  const handlePickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setStatusMsg('Allow photo library permission in Settings.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        const ok = await updatePhoto(res.assets[0].uri);
        setStatusMsg(ok ? 'Photo saved privately.' : 'Could not save photo.');
      }
    } catch {
      setStatusMsg('Could not open gallery right now.');
    }
  };

  const handleSave = async () => {
    clearError();
    const ok = await saveProfile({
      name,
      dob,
      phone,
      email,
      bloodGroup,
      addressCurr,
      addressPerm,
      emergencyName,
      emergencyPhone,
      githubUrl,
      linkedinUrl,
      portfolioUrl,
    });
    if (ok) {
      void triggerLightHaptic();
      setStatusMsg('Profile save ho gayi');
    }
  };

  const handleAddField = async () => {
    clearError();
    const added = await addField({ key: fieldKey, value: fieldVal });
    if (added) {
      void triggerLightHaptic();
      setFieldKey('');
      setFieldVal('');
    }
  };

  const handleQuickShare = async () => {
    const snippet = buildQuickShareText(
      {
        ...initialProfile,
        name,
        dob,
        phone,
        email,
        bloodGroup,
        addressCurr,
        addressPerm,
        emergencyName,
        emergencyPhone,
      },
      fields
    );
    if (!snippet) {
      setStatusMsg('Add your name or phone before sharing.');
      return;
    }
    try {
      await Share.share({ message: snippet });
    } catch {
      setStatusMsg('Could not open share sheet.');
    }
  };

  const handleProfileCardPdf = async () => {
    try {
      const edu = await listEducationEntries();
      const photoDataUrl = initialProfile.photoPath
        ? await fileUriToDataUrl(initialProfile.photoPath, 'image/jpeg')
        : null;
      const html = buildProfileCardA4Html({
        profile: {
          ...initialProfile,
          name,
          dob,
          phone,
          email,
          bloodGroup,
          addressCurr,
          addressPerm,
          emergencyName,
          emergencyPhone,
          githubUrl,
          linkedinUrl,
          portfolioUrl,
        },
        fields,
        education: edu,
        photoDataUrl,
      });
      const pdfUri = await createA4PdfFile(html);
      await shareLocalFile(pdfUri, 'application/pdf', 'Crebhar Profile Card PDF');
      void triggerLightHaptic();
    } catch {
      setStatusMsg('Profile PDF nahi ban paya');
    }
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: colors.bg, color: colors.ink, borderColor: colors.line },
  ];

  return (
    <>
      <View style={[styles.avatarCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Pressable onPress={() => void handlePickPhoto()} style={styles.avatarCircle}>
          {initialProfile.photoPath ? (
            <Image source={{ uri: initialProfile.photoPath }} style={styles.avatarImg} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: colors.accentTint }]}>
              <User size={28} color={colors.accent} />
            </View>
          )}
          <View style={[styles.camBadge, { backgroundColor: colors.accent }]}>
            <Camera size={12} color={colors.onAccent} />
          </View>
        </Pressable>

        <View style={styles.avatarMeta}>
          <Text style={[styles.avatarName, { color: colors.ink }]}>
            {name.trim() || 'Apna naam daalo'}
          </Text>
          <Text style={[styles.avatarSub, { color: colors.mute }]}>
            Offline stored · Photo gallery se hidden
          </Text>
        </View>

        <View style={styles.shareCol}>
          <Pressable
            onPress={() => void handleQuickShare()}
            style={[styles.shareBtn, { backgroundColor: colors.accentTint }]}
          >
            <Share2 size={15} color={colors.accent} />
            <Text style={[styles.shareText, { color: colors.accent }]}>Share</Text>
          </Pressable>
          <Pressable
            onPress={() => void handleProfileCardPdf()}
            style={[styles.shareBtn, { backgroundColor: colors.bg }]}
          >
            <FileText size={15} color={colors.ink} />
            <Text style={[styles.shareText, { color: colors.ink }]}>PDF</Text>
          </Pressable>
        </View>
      </View>

      {error ? <Text style={[styles.feedbackErr, { color: colors.bad }]}>{error}</Text> : null}
      {statusMsg ? (
        <Text style={[styles.feedbackOk, { color: colors.ok }]}>{statusMsg}</Text>
      ) : null}

      <Text style={[styles.sectionTitle, { color: colors.mute }]}>Basic Details</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Poora naam"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <TextInput
          value={dob}
          onChangeText={setDob}
          placeholder="DOB (YYYY-MM-DD)"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <TextInput
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="Phone number"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <TextInput
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="Email"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <TextInput
          value={bloodGroup}
          onChangeText={setBloodGroup}
          placeholder="Blood group (e.g. O+)"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
      </View>

      <Text style={[styles.sectionTitle, { color: colors.mute }]}>Address & Emergency</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <TextInput
          value={addressCurr}
          onChangeText={setAddressCurr}
          placeholder="Current address"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <TextInput
          value={addressPerm}
          onChangeText={setAddressPerm}
          placeholder="Permanent address"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <TextInput
          value={emergencyName}
          onChangeText={setEmergencyName}
          placeholder="Emergency contact naam"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <TextInput
          value={emergencyPhone}
          onChangeText={setEmergencyPhone}
          keyboardType="phone-pad"
          placeholder="Emergency phone"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
      </View>

      <Text style={[styles.sectionTitle, { color: colors.mute }]}>Links</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <TextInput
          value={portfolioUrl}
          onChangeText={setPortfolioUrl}
          autoCapitalize="none"
          placeholder="Portfolio URL"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <TextInput
          value={githubUrl}
          onChangeText={setGithubUrl}
          autoCapitalize="none"
          placeholder="GitHub URL"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <TextInput
          value={linkedinUrl}
          onChangeText={setLinkedinUrl}
          autoCapitalize="none"
          placeholder="LinkedIn URL"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
      </View>

      <Pressable
        onPress={() => void handleSave()}
        style={({ pressed }) => [styles.saveWrap, { opacity: pressed ? 0.88 : 1 }]}
      >
        <LinearGradient
          colors={[colors.accentGradientStart, colors.accentGradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.saveBtn}
        >
          <Text style={[styles.saveText, { color: colors.onAccent }]}>Profile save karo</Text>
        </LinearGradient>
      </Pressable>

      <Text style={[styles.sectionTitle, { color: colors.mute }]}>
        Flexible Fields ({fields.length})
      </Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        {fields.map((f) => (
          <View key={f.id} style={[styles.fieldRow, { borderBottomColor: colors.line }]}>
            <View style={styles.fieldInfo}>
              <Text style={[styles.fieldKey, { color: colors.mute }]}>{f.key}</Text>
              <Text style={[styles.fieldVal, { color: colors.ink }]}>{f.value}</Text>
            </View>
            <Pressable
              onPress={() => setPendingDeleteFieldId(f.id)}
              accessibilityRole="button"
              style={styles.delBtn}
            >
              <Trash2 size={16} color={colors.bad} />
            </Pressable>
          </View>
        ))}

        <View style={styles.addFieldRow}>
          <TextInput
            value={fieldKey}
            onChangeText={setFieldKey}
            placeholder="Label (e.g. UAN)"
            placeholderTextColor={colors.mute}
            style={[inputStyle, styles.halfInput]}
          />
          <TextInput
            value={fieldVal}
            onChangeText={setFieldVal}
            placeholder="Value"
            placeholderTextColor={colors.mute}
            style={[inputStyle, styles.halfInput]}
          />
        </View>
        <Pressable
          onPress={() => void handleAddField()}
          style={[styles.addFieldBtn, { backgroundColor: colors.accentTint }]}
        >
          <Plus size={16} color={colors.accent} />
          <Text style={[styles.addFieldText, { color: colors.accent }]}>Custom field jodo</Text>
        </Pressable>
      </View>
      <ConfirmSheet
        visible={pendingDeleteFieldId !== null}
        title="Remove Field"
        message="Remove this custom field from your profile?"
        onCancel={() => setPendingDeleteFieldId(null)}
        onConfirm={() => {
          if (pendingDeleteFieldId !== null) void deleteField(pendingDeleteFieldId);
          setPendingDeleteFieldId(null);
        }}
      />
    </>
  );
}

export default function ProfileScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const profile = useProfileStore((s) => s.profile);
  const fields = useProfileStore((s) => s.fields);
  const hydrated = useProfileStore((s) => s.hydrated);
  const hydrate = useProfileStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <ScreenContainer bottomInsetSpace={48}>
      <AppHeader title={t('mod_profile_title')} backLabel={t('tab_more')} />

      {!hydrated || !profile ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Text style={{ color: colors.mute }}>Profile load ho rahi hai...</Text>
        </View>
      ) : (
        <ProfileFormInner key={profile.updatedAt} initialProfile={profile} fields={fields} />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  backRow: {
    minHeight: spacing.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
  },
  backText: {
    ...typography.bodyStrong,
  },
  title: {
    ...typography.largeTitle,
    marginBottom: spacing.lg,
  },
  avatarCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    position: 'relative',
  },
  avatarImg: {
    width: 60,
    height: 60,
    borderRadius: radius.pill,
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  camBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarMeta: {
    flex: 1,
  },
  avatarName: {
    ...typography.bodyStrong,
    fontSize: 17,
  },
  avatarSub: {
    ...typography.caption,
  },
  shareCol: {
    gap: spacing.xs,
    alignItems: 'flex-end',
  },
  shareBtn: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  shareText: {
    ...typography.caption,
    fontWeight: '700',
  },
  feedbackErr: {
    ...typography.caption,
    fontWeight: '600',
    marginTop: spacing.md,
  },
  feedbackOk: {
    ...typography.caption,
    fontWeight: '600',
    marginTop: spacing.md,
  },
  sectionTitle: {
    ...typography.section,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  input: {
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    ...typography.body,
    fontSize: 15,
  },
  saveWrap: {
    marginTop: spacing.lg,
    borderRadius: radius.row,
    overflow: 'hidden',
  },
  saveBtn: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    ...typography.bodyStrong,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  fieldInfo: {
    flex: 1,
  },
  fieldKey: {
    ...typography.caption,
  },
  fieldVal: {
    ...typography.bodyStrong,
  },
  delBtn: {
    width: spacing.minTouchTarget,
    height: spacing.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addFieldRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  halfInput: {
    flex: 1,
  },
  addFieldBtn: {
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  addFieldText: {
    ...typography.caption,
    fontSize: 14,
    fontWeight: '700',
  },
});
