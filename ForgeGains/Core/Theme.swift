import SwiftUI
import UIKit

/// Vintage iron-gym look: charcoal, chalk, oxblood and brass.
enum Theme {
    static let charcoal = Color(red: 0.169, green: 0.176, blue: 0.184) // #2B2D2F
    static let panel = Color(red: 0.212, green: 0.224, blue: 0.231)    // #36393B
    static let chalk = Color(red: 0.914, green: 0.878, blue: 0.800)    // #E9E0CC
    static let oxblood = Color(red: 0.620, green: 0.231, blue: 0.180)  // #9E3B2E
    static let brass = Color(red: 0.769, green: 0.604, blue: 0.271)    // #C49A45
    static let iron = Color(red: 0.090, green: 0.094, blue: 0.102)     // #17181A

    static func title(_ size: CGFloat) -> Font { .custom("Copperplate-Bold", size: size, relativeTo: .title) }
    static let body = Font.custom("AmericanTypewriter", size: 17, relativeTo: .body)

    /// Navigation and tab bars. Call once at launch.
    static func apply() {
        let ink = UIColor(chalk)
        let nav = UINavigationBarAppearance()
        nav.configureWithOpaqueBackground()
        nav.backgroundColor = UIColor(iron)
        nav.titleTextAttributes = [.foregroundColor: ink, .font: UIFont(name: "Copperplate-Bold", size: 19) ?? .boldSystemFont(ofSize: 19)]
        nav.largeTitleTextAttributes = [.foregroundColor: ink, .font: UIFont(name: "Copperplate-Bold", size: 34) ?? .boldSystemFont(ofSize: 34)]
        UINavigationBar.appearance().standardAppearance = nav
        UINavigationBar.appearance().scrollEdgeAppearance = nav
        let tabs = UITabBarAppearance()
        tabs.configureWithOpaqueBackground()
        tabs.backgroundColor = UIColor(iron)
        UITabBar.appearance().standardAppearance = tabs
        UITabBar.appearance().scrollEdgeAppearance = tabs
    }
}

struct IronList<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View {
        List { content.listRowBackground(Theme.panel) }
            .scrollContentBackground(.hidden)
            .background(Theme.charcoal)
    }
}

struct IronForm<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View {
        Form { content.listRowBackground(Theme.panel) }
            .scrollContentBackground(.hidden)
            .background(Theme.charcoal)
    }
}

/// A button shaped like a loaded barbell. The plates squeeze in when pressed.
struct BarbellButtonStyle: ButtonStyle {
    @Environment(\.isEnabled) var isEnabled

    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: configuration.isPressed ? 0 : 3) {
            plates(reversed: false)
            configuration.label
                .font(Theme.title(16))
                .foregroundStyle(Theme.chalk)
                .multilineTextAlignment(.center)
                .frame(maxWidth: .infinity, minHeight: 44)
                .padding(.horizontal, 8)
                .background(Theme.oxblood, in: RoundedRectangle(cornerRadius: 4))
                .overlay(RoundedRectangle(cornerRadius: 4).strokeBorder(Theme.brass, lineWidth: 1.5))
            plates(reversed: true)
        }
        .opacity(isEnabled ? 1 : 0.4)
        .scaleEffect(configuration.isPressed ? 0.97 : 1)
        .animation(.spring(duration: 0.2), value: configuration.isPressed)
    }

    private func plates(reversed: Bool) -> some View {
        let heights: [CGFloat] = reversed ? [44, 32, 20] : [20, 32, 44]
        return HStack(spacing: 2) {
            ForEach(heights, id: \.self) { h in
                RoundedRectangle(cornerRadius: 2).fill(Theme.iron)
                    .overlay(RoundedRectangle(cornerRadius: 2).strokeBorder(Theme.brass.opacity(0.7)))
                    .frame(width: 6, height: h)
            }
        }
        .accessibilityHidden(true)
    }
}

extension ButtonStyle where Self == BarbellButtonStyle {
    static var barbell: BarbellButtonStyle { .init() }
}
