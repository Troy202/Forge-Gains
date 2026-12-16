import SwiftUI

@main
struct ForgeGainsApp: App {
    @StateObject var auth = AuthStore()

    init() { Theme.apply() }

    var body: some Scene {
        WindowGroup {
            Group {
            if Config.isConfigured {
                RootView().environmentObject(auth)
            } else {
                ContentUnavailableView("Finish setup", systemImage: "wrench.and.screwdriver",
                    description: Text("Add your Supabase URL and anon key in Core/Config.swift. See README."))
            }
            }
            .preferredColorScheme(.dark)
            .tint(Theme.brass)
            .foregroundStyle(Theme.chalk)
            .font(Theme.body)
        }
    }
}

struct RootView: View {
    @EnvironmentObject var auth: AuthStore

    var body: some View {
        ZStack {
            Theme.charcoal.ignoresSafeArea()
            switch auth.phase {
            case .loading: LoadingPlate()
            case .signedOut: AuthView()
            case .needsCode: TwoFactorView()
            case .onboarding: OnboardingView()
            case .offerPlan: PlanOfferView()
            case .ready: MainView()
            case .suspended:
                MessageView(title: "Account suspended", text: "Contact support for help.")
            case .failed(let message):
                MessageView(title: "Couldn't load your account", text: message)
            }
        }
        .task { await auth.refresh() }
    }
}

struct MessageView: View {
    @EnvironmentObject var auth: AuthStore
    let title: String
    let text: String

    var body: some View {
        VStack(spacing: 16) {
            Text(title).font(.title2.bold())
            Text(text).foregroundStyle(.secondary).multilineTextAlignment(.center)
            Button("Try again") { Task { await auth.refresh() } }.buttonStyle(.barbell)
            Button("Sign out") { Task { await auth.signOut() } }
        }.padding()
    }
}

struct MainView: View {
    @EnvironmentObject var auth: AuthStore

    var body: some View {
        TabView {
            WeekView().tabItem { Label("Week", systemImage: "calendar") }
            LibraryTab().tabItem { Label("Exercises", systemImage: "dumbbell.fill") }
            GroupsView().tabItem { Label("Groups", systemImage: "figure.strengthtraining.traditional") }
            NutritionView().tabItem { Label("Nutrition", systemImage: "fork.knife") }
            SettingsView().tabItem { Label("Profile", systemImage: "trophy.fill") }
        }
    }
}

/// A weight plate that spins while the app loads.
struct LoadingPlate: View {
    @State var spinning = false
    var body: some View {
        Image(systemName: "circle.circle.fill")
            .font(.system(size: 56)).foregroundStyle(Theme.brass)
            .overlay(Rectangle().fill(Theme.oxblood).frame(width: 4, height: 20).offset(y: -18))
            .rotationEffect(.degrees(spinning ? 360 : 0))
            .animation(.linear(duration: 1).repeatForever(autoreverses: false), value: spinning)
            .onAppear { spinning = true }
            .accessibilityLabel("Loading")
    }
}
