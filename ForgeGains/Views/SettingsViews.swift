import SwiftUI

struct SettingsView: View {
    @EnvironmentObject var auth: AuthStore
    @State var editing = false
    @State var planning = false
    @State var confirmDelete = false
    @State var twoFactor = false

    var body: some View {
        NavigationStack {
            IronList {
                if let p = auth.profile {
                    Section(p.display_name) {
                        LabeledContent("Weight", value: "\(Int(Units.lb(p.weight_kg).rounded())) lb")
                        if !Age.isTeen(p.birth_year) {
                            LabeledContent("Goal", value: "\(Int(Units.lb(p.goal_weight_kg).rounded())) lb")
                        }
                        Button("Edit profile and goals") { editing = true }
                        Button("Generate a new plan") { planning = true }
                    }
                }
                Section("Security") {
                    if twoFactor { Label("Two-factor sign-in is on", systemImage: "checkmark.shield") }
                    else { NavigationLink("Turn on two-factor sign-in") { TwoFactorSetupView() } }
                }
                if auth.isAdmin {
                    Section("Administrator") {
                        if twoFactor { NavigationLink("Manage accounts") { AdminView() } }
                        else { Text("Turn on two-factor sign-in to unlock admin tools.") }
                    }
                }
                Section {
                    Button("Sign out") { Task { await auth.signOut() } }
                    Button("Delete my account", role: .destructive) { confirmDelete = true }
                }
                Section {
                    Text("Exercise data: free-exercise-db (public domain). Barcode data: Open Food Facts.")
                        .font(.caption).foregroundStyle(.secondary)
                }
            }
            .navigationTitle("Profile")
            .sheet(isPresented: $editing) { OnboardingView(editing: auth.profile) }
            .sheet(isPresented: $planning) { PlanOfferView(fromSettings: true) }
            .confirmationDialog("Permanently delete your account and all data?", isPresented: $confirmDelete, titleVisibility: .visible) {
                Button("Delete everything", role: .destructive) {
                    Task {
                        do { try await Backend.deleteAccount(); await auth.signOut() } catch { await auth.refresh() }
                    }
                }
            }
            .onAppear { Task { twoFactor = await auth.hasTwoFactor() } }
        }
    }
}

struct AdminView: View {
    @State var users: [AdminUser] = []
    @State var error: String?

    var body: some View {
        IronList {
            if let error { Text(error).foregroundStyle(.red) }
            Section("\(users.count) accounts") {
                ForEach(users) { user in
                    VStack(alignment: .leading) {
                        Text(user.email ?? "No email")
                        Text("Joined \(String(user.created_at.prefix(10)))").font(.caption).foregroundStyle(.secondary)
                        AsyncButton(title: user.suspended ? "Restore access" : "Suspend") {
                            try await Backend.suspend(user.id, !user.suspended)
                            await load()
                        }
                    }
                }
            }
        }
        .navigationTitle("Accounts")
        .task { await load() }
    }

    private func load() async {
        do { users = try await Backend.adminUsers(); error = nil }
        catch { self.error = error.localizedDescription }
    }
}
