import Foundation
import Supabase

/// All database calls. Row Level Security on the server decides what is allowed.
enum Backend {
    static let client = SupabaseClient(
        supabaseURL: URL(string: Config.isConfigured ? Config.supabaseURL : "https://invalid.local")!,
        supabaseKey: Config.supabaseKey
    )

    static func profile(_ userID: UUID) async throws -> Profile? {
        let rows: [Profile] = try await client.from("profiles").select()
            .eq("user_id", value: userID).execute().value
        return rows.first
    }
    static func save(_ profile: Profile) async throws {
        try await client.from("profiles").upsert(profile).execute()
    }

    static func groups() async throws -> [WorkoutGroup] {
        try await client.from("workout_groups").select().order("name").execute().value
    }
    static func items(in group: UUID) async throws -> [GroupItem] {
        try await client.from("group_items").select()
            .eq("group_id", value: group).order("position").execute().value
    }
    static func days(from: String, to: String) async throws -> [DayItem] {
        try await client.from("day_items").select()
            .gte("day", value: from).lte("day", value: to).order("position").execute().value
    }
    static func food(on day: String) async throws -> [FoodLog] {
        try await client.from("food_logs").select().eq("day", value: day).execute().value
    }
    static func recentFood() async throws -> [FoodLog] {
        try await client.from("food_logs").select().order("day", ascending: false).limit(40).execute().value
    }
    static func history(_ exerciseID: String) async throws -> [SetLog] {
        // Latest sets for "last time" hints.
        try await client.from("set_logs").select().eq("exercise_id", value: exerciseID).limit(200).execute().value
    }

    static func insert<T: Encodable & Sendable>(_ table: String, _ rows: [T]) async throws {
        guard !rows.isEmpty else { return }
        try await client.from(table).insert(rows).execute()
    }
    static func delete(_ table: String, id: UUID) async throws {
        try await client.from(table).delete().eq("id", value: id).execute()
    }
    static func finish(session id: UUID) async throws {
        try await client.from("workout_sessions").update(["ended_at": Day.now()]).eq("id", value: id).execute()
    }

    /// Creates the plan's groups and schedules them for `weeks` weeks, skipping past days.
    static func accept(_ plan: [PlanDay], weeks: Int = 4) async throws {
        var seen = Set<String>()
        for day in plan where !seen.contains(day.title) {
            seen.insert(day.title)
            let group = WorkoutGroup(name: day.title, category: day.category, split_name: "My plan")
            try await insert("workout_groups", [group])
            try await insert("group_items", day.items.enumerated().map { i, x in
                GroupItem(group_id: group.id, exercise_id: x.exerciseID, position: i,
                          sets: x.sets, reps: x.reps, seconds: x.seconds)
            })
        }
        let start = Day.monday(of: Date())
        let today = Day.key(Date())
        var rows: [DayItem] = []
        for week in 0..<weeks {
            for day in plan {
                let key = Day.key(Day.add(week * 7 + day.weekday, to: start))
                if key < today { continue }
                rows += day.items.enumerated().map { i, x in
                    DayItem(day: key, label: day.title, exercise_id: x.exerciseID, position: i,
                            sets: x.sets, reps: x.reps, seconds: x.seconds)
                }
            }
        }
        try await insert("day_items", rows)
    }

    static func status() async throws -> AccountStatus {
        try await client.rpc("my_status").execute().value
    }
    static func adminUsers() async throws -> [AdminUser] {
        try await client.rpc("admin_list_users").execute().value
    }
    static func suspend(_ id: UUID, _ value: Bool) async throws {
        struct P: Encodable { let target: UUID; let suspend: Bool }
        try await client.rpc("admin_set_suspended", params: P(target: id, suspend: value)).execute()
    }
    static func deleteAccount() async throws {
        try await client.rpc("delete_my_account").execute()
    }
}
