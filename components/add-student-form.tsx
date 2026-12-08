
import { router } from "expo-router";
import * as Location from "expo-location";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { useStudents } from "../context/students-context";
import { Student } from "../data/students";
import FormField from "./form-field";

interface FormData {
    name: string;
    studentId: string;
    department: string;
    bio: string;
    skillsText: string;
}

interface FormErrors {
    name?: string;
    studentId?: string;
    department?: string;
    bio?: string;
}

function validateForm(data: FormData): FormErrors {
    const newErrors: FormErrors = {};

    if (data.name.trim().length === 0) {
        newErrors.name = "Name is required.";
    } else if (data.name.trim().length < 3) {
        newErrors.name = "Name must be at least 3 characters.";
    }

    const idPattern = /^\d{2}-\d{5}-\d$/;

    if (data.studentId.trim().length === 0) {
        newErrors.studentId = "Student ID is required.";
    } else if (!idPattern.test(data.studentId.trim())) {
        newErrors.studentId =
            "Format must be NN-NNNNN-N (e.g. 22-12345-1).";
    }

    if (data.department.trim().length === 0) {
        newErrors.department = "Department is required.";
    }

    if (data.bio.trim().length === 0) {
        newErrors.bio = "Bio is required.";
    } else if (data.bio.trim().length < 10) {
        newErrors.bio = "Bio must be at least 10 characters.";
    }

    return newErrors;
}

export default function AddStudentForm() {
    const { dispatch } = useStudents();

    const [formData, setFormData] = useState<FormData>({
        name: "",
        studentId: "",
        department: "",
        bio: "",
        skillsText: "",
    });

    const [errors, setErrors] = useState<FormErrors>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [touched, setTouched] = useState<Record<string, boolean>>({});
    const [submitAttempted, setSubmitAttempted] = useState(false);
    const [submitTrigger, setSubmitTrigger] = useState(false);

    // Location state
    const [city, setCity] = useState<string | null>(null);
    const [locationLoading, setLocationLoading] = useState(false);

    // Fetch current location
    const fetchLocation = async () => {
        try {
            setLocationLoading(true);

            const { status } =
                await Location.requestForegroundPermissionsAsync();

            if (status !== "granted") {
                setCity("Permission denied");
                return;
            }

            const loc = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });

            const results = await Location.reverseGeocodeAsync({
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
            });

            setCity(results[0]?.city ?? "Unknown");
        } catch (error) {
            console.error("Location error:", error);
            setCity("Unable to fetch location");
        } finally {
            setLocationLoading(false);
        }
    };

    const updateField = (field: keyof FormData, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const markTouched = (field: keyof FormData) => {
        setTouched((prev) => ({ ...prev, [field]: true }));
    };

    const getFieldError = (field: keyof FormErrors) => {
        return touched[field] || submitAttempted
            ? errors[field]
            : undefined;
    };

    useEffect(() => {
        setErrors(validateForm(formData));
    }, [formData]);

    const isFormValid =
        Object.keys(validateForm(formData)).length === 0;

    const handleSubmitPress = () => {
        setTouched((prev) => ({
            ...prev,
            name: true,
            studentId: true,
            department: true,
            bio: true,
        }));

        setSubmitAttempted(true);

        if (isFormValid) {
            setIsSubmitting(true);
            setSubmitTrigger(true);
        }
    };

    useEffect(() => {
        if (!submitTrigger) return;

        const timeoutId = setTimeout(() => {
            const newStudent: Student = {
                id: Date.now().toString(),
                name: formData.name.trim(),
                studentId: formData.studentId.trim(),
                department: formData.department.trim(),
                bio: formData.bio.trim(),
                skills: formData.skillsText
                    .split(",")
                    .map((s) => s.trim())
                    .filter((s) => s.length > 0),
                avatarUrl:
                    "https://i.pravatar.cc/150?u=" + Date.now(),
            };

            setIsSubmitting(false);
            setSubmitTrigger(false);

            dispatch({
                type: "ADD_STUDENT",
                payload: newStudent,
            });

            router.back();
        }, 1500);

        return () => clearTimeout(timeoutId);
    }, [submitTrigger, formData, dispatch]);

    return (
        <ScrollView style={styles.container}>
            <Text style={styles.heading}>
                Join the Directory
            </Text>

            <Text style={styles.subheading}>
                Fill in your details below to add yourself to StudentDirectory.
            </Text>

            <FormField
                label="Full Name"
                value={formData.name}
                onChangeText={(text) => updateField("name", text)}
                onBlur={() => markTouched("name")}
                placeholder="e.g. Ashraful Haque"
                error={getFieldError("name")}
            />

            <FormField
                label="Student ID"
                value={formData.studentId}
                onChangeText={(text) => updateField("studentId", text)}
                onBlur={() => markTouched("studentId")}
                placeholder="e.g. 22-12345-1"
                autoCapitalize="none"
                error={getFieldError("studentId")}
            />

            <FormField
                label="Department"
                value={formData.department}
                onChangeText={(text) => updateField("department", text)}
                onBlur={() => markTouched("department")}
                placeholder="e.g. Computer Science"
                error={getFieldError("department")}
            />

            {/* Location Field */}
            <View style={styles.locationContainer}>
                <Text style={styles.locationLabel}>
                    Your Location
                </Text>

                <Pressable
                    style={styles.locationButton}
                    onPress={fetchLocation}
                    disabled={locationLoading}
                >
                    {locationLoading ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text style={styles.locationButtonText}>
                            Use My Location
                        </Text>
                    )}
                </Pressable>

                {city && (
                    <Text style={styles.locationText}>
                        Detected city: {city}
                    </Text>
                )}
            </View>

            <FormField
                label="Bio"
                value={formData.bio}
                onChangeText={(text) => updateField("bio", text)}
                onBlur={() => markTouched("bio")}
                placeholder="A short sentence about yourself..."
                multiline
                error={getFieldError("bio")}
            />

            <FormField
                label="Skills (comma-separated)"
                value={formData.skillsText}
                onChangeText={(text) => updateField("skillsText", text)}
                onBlur={() => markTouched("skillsText")}
                placeholder="e.g. React Native, TypeScript, Figma"
                autoCapitalize="none"
            />

            <Pressable
                style={[
                    styles.button,
                    !isFormValid && styles.buttonDisabled,
                ]}
                onPress={handleSubmitPress}
                disabled={!isFormValid || isSubmitting}
            >
                {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                ) : (
                    <Text style={styles.buttonText}>
                        Join Directory
                    </Text>
                )}
            </Pressable>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF",
        padding: 20,
    },
    heading: {
        fontSize: 20,
        fontWeight: "800",
        color: "#0D1F4E",
        marginBottom: 4,
    },
    subheading: {
        fontSize: 13,
        color: "#64748B",
        marginBottom: 24,
        lineHeight: 19,
    },
    locationContainer: {
        marginBottom: 18,
    },
    locationLabel: {
        fontSize: 14,
        fontWeight: "600",
        color: "#334155",
        marginBottom: 8,
    },
    locationButton: {
        backgroundColor: "#0D9488",
        borderRadius: 10,
        paddingVertical: 12,
        alignItems: "center",
    },
    locationButtonText: {
        color: "#FFFFFF",
        fontSize: 14,
        fontWeight: "700",
    },
    locationText: {
        marginTop: 10,
        color: "#0D9488",
        fontSize: 14,
        fontWeight: "600",
    },
    button: {
        backgroundColor: "#0D9488",
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center",
        marginTop: 8,
        marginBottom: 32,
    },
    buttonDisabled: {
        backgroundColor: "#CBD5E1",
    },
    buttonText: {
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: "700",
    },
});
