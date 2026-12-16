import Foundation

struct Targets {
    var calories: Int, protein: Int, carbs: Int, fat: Int, waterOz: Int
    var weeksToGoal: Int?
}

struct PlanDay: Identifiable {
    var id: Int { weekday }
    var weekday: Int // 0 = Monday
    var title: String
    var category: String
    var items: [(exerciseID: String, sets: Int, reps: Int?, seconds: Int?)]
}

enum PlanGenerator {
    static let dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

    static func bmi(weightKg: Double, heightCm: Double) -> Double {
        weightKg / pow(heightCm / 100, 2)
    }

    /// Estimates only (Mifflin-St Jeor, an adult formula). Not medical advice.
    /// Returns nil for teens: growing bodies should not be given calorie targets by an app.
    static func targets(for p: Profile) -> Targets? {
        if Age.isTeen(p.birth_year) { return nil }
        let sexTerm: Double = p.sex == "male" ? 5 : (p.sex == "female" ? -161 : -78)
        let bmr = 10 * p.weight_kg + 6.25 * p.height_cm - 5 * Double(Age.years(p.birth_year)) + sexTerm
        let activity = p.days_per_week >= 5 ? 1.55 : (p.days_per_week >= 3 ? 1.45 : 1.35)
        let maintenance = bmr * activity
        let underweight = bmi(weightKg: p.weight_kg, heightCm: p.height_cm) < 18.5
        var calories = maintenance
        if p.goal == "lose" && !underweight { calories -= min(500, maintenance * 0.2) }
        if p.goal == "muscle" { calories += 300 }
        calories = max(calories, p.sex == "male" ? 1500 : 1200)

        let proteinWeight = bmi(weightKg: p.weight_kg, heightCm: p.height_cm) > 30 ? p.goal_weight_kg : p.weight_kg
        let protein = proteinWeight * 1.6
        let fat = calories * 0.25 / 9
        let carbs = max(0, (calories - protein * 4 - fat * 9) / 4)

        var weeks: Int?
        let diff = p.goal_weight_kg - p.weight_kg
        if p.goal == "lose" && diff < 0 { weeks = Int((-diff / 0.45).rounded(.up)) }
        if p.goal == "muscle" && diff > 0 { weeks = Int((diff / 0.2).rounded(.up)) }

        return Targets(calories: Int(calories), protein: Int(protein), carbs: Int(carbs), fat: Int(fat),
                       waterOz: Int(min(p.weight_kg * 35, 3700) / Units.mlPerOz), weeksToGoal: weeks)
    }

    // Each movement slot lists [gym, dumbbells, bodyweight] choices.
    private static let slots: [String: [String]] = [
        "squat": ["Barbell_Squat", "Goblet_Squat", "Bodyweight_Squat"],
        "hinge": ["Romanian_Deadlift", "Stiff-Legged_Dumbbell_Deadlift", "Single_Leg_Glute_Bridge"],
        "lunge": ["Leg_Press", "Dumbbell_Lunges", "Bodyweight_Walking_Lunge"],
        "ham": ["Lying_Leg_Curls", "x_bulgarian", "x_nordic"],
        "calf": ["Standing_Calf_Raises", "Standing_Dumbbell_Calf_Raise", "Standing_Calf_Raises"],
        "chest": ["Barbell_Bench_Press_-_Medium_Grip", "Dumbbell_Bench_Press", "Pushups"],
        "incline": ["Incline_Dumbbell_Press", "Incline_Dumbbell_Press", "Decline_Push-Up"],
        "press": ["Standing_Military_Press", "Dumbbell_Shoulder_Press", "Handstand_Push-Ups"],
        "lateral": ["Side_Lateral_Raise", "Side_Lateral_Raise", "x_sideplank"],
        "triceps": ["Triceps_Pushdown", "Standing_Dumbbell_Triceps_Extension", "Bench_Dips"],
        "vpull": ["Wide-Grip_Lat_Pulldown", "Bent-Arm_Dumbbell_Pullover", "Pullups"],
        "row": ["Seated_Cable_Rows", "One-Arm_Dumbbell_Row", "Inverted_Row"],
        "rear": ["Face_Pull", "Seated_Bent-Over_Rear_Delt_Raise", "Superman"],
        "biceps": ["Barbell_Curl", "Dumbbell_Bicep_Curl", "Chin-Up"],
        "abs1": ["Plank", "Plank", "Plank"],
        "abs2": ["Hanging_Leg_Raise", "Russian_Twist", "Dead_Bug"],
        "cardio": ["Bicycling_Stationary", "Mountain_Climbers", "Mountain_Climbers"],
    ]

    private static let days: [String: (String, [String])] = [
        "push": ("Push", ["chest", "press", "incline", "lateral", "triceps"]),
        "pull": ("Pull", ["vpull", "row", "rear", "biceps", "abs2"]),
        "legs": ("Legs", ["squat", "hinge", "lunge", "ham", "calf"]),
        "upper": ("Upper Body", ["chest", "row", "press", "vpull", "biceps", "triceps"]),
        "lower": ("Lower Body", ["squat", "hinge", "lunge", "calf", "abs1"]),
        "fullA": ("Full Body A", ["squat", "chest", "row", "lateral", "abs1"]),
        "fullB": ("Full Body B", ["hinge", "press", "vpull", "lunge", "abs2"]),
        "back_bi": ("Back & Biceps", ["vpull", "row", "rear", "biceps"]),
        "chest_sh_tri": ("Chest, Shoulders & Triceps", ["chest", "incline", "press", "lateral", "triceps"]),
        "abs": ("Abs", ["abs1", "abs2"]),
    ]

    static func plan(for p: Profile) -> [PlanDay] {
        let count = p.days_per_week
        let weekdays: [Int]
        switch count {
        case 2: weekdays = [0, 3]
        case 3: weekdays = [0, 2, 4]
        case 4: weekdays = [0, 1, 3, 4]
        case 5: weekdays = [0, 1, 2, 4, 5]
        default: weekdays = [0, 1, 2, 3, 4, 5]
        }
        let rotation: [String]
        switch p.split_pref {
        case "ppl": rotation = ["push", "pull", "legs"]
        case "bro": rotation = ["back_bi", "chest_sh_tri", "legs"]
        case "upper_lower": rotation = ["upper", "lower"]
        case "full": rotation = ["fullA", "fullB"]
        default:
            if count == 2 || (count == 3 && p.experience == "beginner") { rotation = ["fullA", "fullB"] }
            else if count == 4 { rotation = ["upper", "lower"] }
            else if count == 5 { rotation = ["push", "pull", "legs", "upper", "lower"] }
            else { rotation = ["push", "pull", "legs"] }
        }
        return weekdays.enumerated().map { i, weekday in
            let key = rotation[i % rotation.count]
            var items = exercises(for: key, profile: p)
            if p.goal == "lose" {
                let column = equipmentColumn(p.equipment)
                items.append((exerciseID: slots["cardio"]![column], sets: 1, reps: nil, seconds: 900))
            }
            return PlanDay(weekday: weekday, title: days[key]!.0, category: key.hasPrefix("full") ? "full" : key, items: items)
        }
    }

    private static func equipmentColumn(_ equipment: String) -> Int {
        equipment == "gym" ? 0 : (equipment == "dumbbells" ? 1 : 2)
    }

    /// Suggested exercises for one kind of training day.
    static func exercises(for key: String, profile p: Profile) -> [(exerciseID: String, sets: Int, reps: Int?, seconds: Int?)] {
        let key = key == "full" ? "fullA" : key
        guard let names = days[key]?.1 else { return [] }
        let column = equipmentColumn(p.equipment)
        let teen = Age.isTeen(p.birth_year)
        var sets = (p.experience == "beginner" || teen) ? 3 : 4
        var reps = 10
        if p.goal == "strength" && !teen { reps = 5 }
        if p.goal == "lose" { reps = 12; sets = 3 }

        return names.compactMap { slot -> (exerciseID: String, sets: Int, reps: Int?, seconds: Int?)? in
            var id = slots[slot]![column]
            // Gentler swaps for beginners and teens.
            if p.experience == "beginner" || teen {
                if id == "x_nordic" || id == "x_bulgarian" { id = "Single_Leg_Glute_Bridge" }
                if id == "Handstand_Push-Ups" { id = "Pushups" }
                if id == "Pullups" || id == "Chin-Up" { id = "Inverted_Row" }
            }
            guard let ex = ExerciseLibrary.find(id) else { return nil }
            if ex.isTimed { return (exerciseID: id, sets: 3, reps: nil, seconds: 30) }
            return (exerciseID: id, sets: sets, reps: reps, seconds: nil)
        }
    }
}
