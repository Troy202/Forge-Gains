import Foundation

struct Profile: Codable, Equatable {
    var user_id: UUID
    var display_name: String
    var birth_year: Int
    var sex: String
    var height_cm: Double
    var weight_kg: Double
    var goal_weight_kg: Double
    var goal: String
    var reason: String
    var experience: String
    var days_per_week: Int
    var equipment: String
    var split_pref: String = "auto"
}

/// Age rules. Only the birth year is stored, so these round toward the safer side.
enum Age {
    static func years(_ birthYear: Int) -> Int { Day.calendar.component(.year, from: Date()) - birthYear }
    static func canHaveAccount(_ birthYear: Int) -> Bool { years(birthYear) >= 14 }
    static func isTeen(_ birthYear: Int) -> Bool { years(birthYear) <= 18 }
}

struct WorkoutGroup: Codable, Identifiable, Hashable {
    var id = UUID()
    var name: String
    var category: String
    var split_name: String = ""
}

struct GroupItem: Codable, Identifiable {
    var id = UUID()
    var group_id: UUID
    var exercise_id: String
    var position: Int
    var sets: Int
    var reps: Int?
    var seconds: Int?
}

struct DayItem: Codable, Identifiable {
    var id = UUID()
    var day: String
    var label: String
    var exercise_id: String
    var position: Int
    var sets: Int
    var reps: Int?
    var seconds: Int?
}

struct WorkoutSession: Codable, Identifiable {
    var id = UUID()
    var day: String
    var started_at: String
    var ended_at: String?
}

struct SetLog: Codable, Identifiable {
    var id = UUID()
    var session_id: UUID
    var exercise_id: String
    var set_number: Int
    var reps: Int?
    var weight_kg: Double?
    var seconds: Int?
}

struct FoodLog: Codable, Identifiable {
    var id = UUID()
    var day: String
    var meal: String
    var name: String
    var calories: Double = 0
    var protein_g: Double = 0
    var carbs_g: Double = 0
    var fat_g: Double = 0
    var water_ml: Double = 0
}

struct AccountStatus: Codable { var admin: Bool; var suspended: Bool }

struct AdminUser: Codable, Identifiable {
    var id: UUID
    var email: String?
    var created_at: String
    var last_sign_in_at: String?
    var suspended: Bool
}

enum Units {
    static let kgPerLb = 0.45359237
    static func lb(_ kg: Double) -> Double { kg / kgPerLb }
    static func kg(_ lb: Double) -> Double { lb * kgPerLb }
    static let mlPerOz = 29.5735
}

/// Calendar days are stored as "yyyy-MM-dd" in the user's local time.
enum Day {
    static var calendar: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.firstWeekday = 2 // Monday
        c.timeZone = .current
        return c
    }
    static func key(_ date: Date) -> String {
        let p = calendar.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", p.year!, p.month!, p.day!)
    }
    static func monday(of date: Date) -> Date {
        calendar.dateInterval(of: .weekOfYear, for: date)!.start
    }
    static func add(_ days: Int, to date: Date) -> Date {
        calendar.date(byAdding: .day, value: days, to: date)!
    }
    static func now() -> String { ISO8601DateFormatter().string(from: Date()) }
}
