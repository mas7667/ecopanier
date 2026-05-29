import React, { useEffect, useState } from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, TextInput, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { InventoryItem } from '../types';
import { CATEGORIES, UNITS } from '../constants';
import { DatePicker } from './forms/DatePicker';
import { computeExpiryStatus } from '../utils/expiry';

interface ItemEditModalProps {
	visible: boolean;
	item: InventoryItem | null;
	onClose: () => void;
	onSave: (item: InventoryItem) => void;
}

const formatDate = (date: Date): string => {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
};

const ItemEditModal: React.FC<ItemEditModalProps> = ({
	visible,
	item,
	onClose,
	onSave,
}) => {
	const [name, setName] = useState('');
	const [quantity, setQuantity] = useState('1');
	const [unit, setUnit] = useState('unité');
	const [category, setCategory] = useState(CATEGORIES[1]);
	const [expiryDate, setExpiryDate] = useState<Date>(new Date());

	useEffect(() => {
		if (!visible) return;
		if (item) {
			setName(item.name);
			setQuantity(String(item.quantity));
			setUnit(item.unit || 'unité');
			setCategory(item.category);
			const parsedDate = new Date(item.expiryDate);
			setExpiryDate(isNaN(parsedDate.getTime()) ? new Date() : parsedDate);
		} else {
			setName('');
			setQuantity('1');
			setUnit('unité');
			setCategory(CATEGORIES[1]);
			setExpiryDate(new Date());
		}
	}, [visible, item]);

	const isCreating = item === null;

	const handleSave = () => {
		if (!name.trim()) {
			Alert.alert('Erreur', 'Le nom est requis');
			return;
		}

		const parsedQuantity = parseFloat(quantity);
		if (Number.isNaN(parsedQuantity) || parsedQuantity <= 0) {
			Alert.alert('Erreur', 'Quantité invalide');
			return;
		}

		const isoExpiry = formatDate(expiryDate);
		const { daysUntilExpiry, status } = computeExpiryStatus(isoExpiry);
		const savedItem: InventoryItem = {
			id: item?.id ?? Date.now().toString(),
			image: item?.image ?? 'https://picsum.photos/200',
			barcode: item?.barcode,
			name: name.trim(),
			quantity: parsedQuantity,
			unit: unit.trim() || 'unité',
			category,
			expiryDate: isoExpiry,
			daysUntilExpiry,
			status,
		};

		onSave(savedItem);
	};

	return (
		<Modal
			animationType="slide"
			transparent
			visible={visible}
			onRequestClose={onClose}
		>
			<KeyboardAvoidingView
				behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
				style={styles.modalOverlay}
			>
				<View style={styles.modalContent}>
					<View style={styles.modalHeader}>
						<Text style={styles.modalTitle}>{isCreating ? 'Ajouter un aliment' : 'Modifier l\'article'}</Text>
						<TouchableOpacity onPress={onClose}>
							<Ionicons name="close" size={24} color="#374151" />
						</TouchableOpacity>
					</View>

					<ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
					<View style={styles.inputGroup}>
						<Text style={styles.label}>Nom du produit</Text>
						<TextInput
							style={styles.input}
							value={name}
							onChangeText={setName}
							placeholder="Ex: Pommes"
						/>
					</View>

					<View style={styles.inputGroup}>
						<Text style={styles.label}>Quantité</Text>
						<TextInput
							style={styles.input}
							value={quantity}
							onChangeText={setQuantity}
							keyboardType="numeric"
							placeholder="1"
						/>
					</View>

					<View style={styles.inputGroup}>
						<Text style={styles.label}>Unité</Text>
						<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
							{UNITS.map((u) => (
								<TouchableOpacity
									key={u}
									style={[styles.catOption, unit === u && styles.catOptionActive]}
									onPress={() => setUnit(u)}
								>
									<Text style={[styles.catOptionText, unit === u && styles.catOptionTextActive]}>{u}</Text>
								</TouchableOpacity>
							))}
						</ScrollView>
					</View>

					<View style={styles.inputGroup}>
						<Text style={styles.label}>Catégorie</Text>
						<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
							{CATEGORIES.slice(1).map((cat) => (
								<TouchableOpacity
									key={cat}
									style={[styles.catOption, category === cat && styles.catOptionActive]}
									onPress={() => setCategory(cat)}
								>
									<Text style={[styles.catOptionText, category === cat && styles.catOptionTextActive]}>
										{cat}
									</Text>
								</TouchableOpacity>
							))}
						</ScrollView>
					</View>

					<View style={styles.inputGroup}>
						<DatePicker
							value={expiryDate}
							onChange={setExpiryDate}
							label="Date d'expiration"
						/>
					</View>
					</ScrollView>

					<View style={styles.actions}>
						<TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
							<Text style={styles.cancelBtnText}>Annuler</Text>
						</TouchableOpacity>
						<TouchableOpacity style={styles.submitBtn} onPress={handleSave}>
							<Text style={styles.submitBtnText}>Enregistrer</Text>
						</TouchableOpacity>
					</View>
				</View>
			</KeyboardAvoidingView>
		</Modal>
	);
};

const styles = StyleSheet.create({
	modalOverlay: {
		flex: 1,
		backgroundColor: 'rgba(0,0,0,0.5)',
		justifyContent: 'flex-end',
	},
	modalContent: {
		backgroundColor: '#fff',
		borderTopLeftRadius: 24,
		borderTopRightRadius: 24,
		padding: 24,
		maxHeight: '90%',
	},
	modalHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 24,
	},
	modalTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: '#111827',
	},
	inputGroup: {
		marginBottom: 20,
	},
	label: {
		fontSize: 14,
		fontWeight: '600',
		color: '#374151',
		marginBottom: 8,
	},
	input: {
		backgroundColor: '#f9fafb',
		borderWidth: 1,
		borderColor: '#e5e7eb',
		borderRadius: 12,
		padding: 12,
		fontSize: 16,
	},
	chipRow: {
		flexDirection: 'row',
		gap: 8,
		paddingVertical: 2,
	},
	catOption: {
		paddingHorizontal: 12,
		paddingVertical: 8,
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#e5e7eb',
	},
	catOptionActive: {
		backgroundColor: '#111827',
		borderColor: '#111827',
	},
	catOptionText: {
		fontSize: 12,
		color: '#374151',
	},
	catOptionTextActive: {
		color: '#fff',
	},
	actions: {
		flexDirection: 'row',
		gap: 12,
		marginTop: 8,
	},
	cancelBtn: {
		flex: 1,
		backgroundColor: '#f3f4f6',
		padding: 14,
		borderRadius: 12,
		alignItems: 'center',
	},
	cancelBtnText: {
		color: '#374151',
		fontWeight: '700',
	},
	submitBtn: {
		flex: 1,
		backgroundColor: '#00C8B4',
		padding: 14,
		borderRadius: 12,
		alignItems: 'center',
	},
	submitBtnText: {
		color: '#fff',
		fontWeight: '700',
	},
});

export default ItemEditModal;
