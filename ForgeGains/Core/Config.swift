import Foundation

enum Config {
    // Supabase dashboard > Project Settings > API.
    // The anon/publishable key is meant to ship in apps. NEVER put the service_role/secret key here.
    static let supabaseURL = "https://YOUR-PROJECT.supabase.co"
    static let supabaseKey = "YOUR-ANON-KEY"
    static var isConfigured: Bool { !supabaseURL.contains("YOUR-") && !supabaseKey.contains("YOUR-") }
}
