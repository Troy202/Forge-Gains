import AVKit
import SwiftUI

struct Exercise: Codable, Identifiable, Hashable {
    let id: String
    let name: String
    let category: String
    let level: String
    let equipment: String
    let muscles: [String]
    let steps: [String]
    let images: [String]
    /// Cardio, stretches and static holds are tracked by time instead of reps.
    var isTimed: Bool {
        category == "cardio" || category == "stretching"
            || ["Plank", "Hold", "Wall Sit"].contains { name.contains($0) }
    }
}

enum ExerciseLibrary {
    static let all: [Exercise] = {
        guard let url = Bundle.main.url(forResource: "exercises", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let list = try? JSONDecoder().decode([Exercise].self, from: data) else { return [] }
        return list
    }()
    private static let byID = Dictionary(uniqueKeysWithValues: all.map { ($0.id, $0) })
    static func find(_ id: String) -> Exercise? { byID[id] }
    static func name(_ id: String) -> String { byID[id]?.name ?? "Unknown exercise" }
    static let muscleNames = Array(Set(all.flatMap(\.muscles))).sorted()
}

/// Several groups created together.
struct SplitTemplate: Identifiable {
    var id: String { title }
    let title: String
    let parts: [String] // GroupTemplate ids
    static let all: [SplitTemplate] = [
        .init(title: "Push / Pull / Legs", parts: ["push", "pull", "legs"]),
        .init(title: "Back & Bi / Chest, Shoulders & Tri / Legs", parts: ["back_bi", "chest_sh_tri", "legs"]),
        .init(title: "Upper / Lower", parts: ["upper", "lower"]),
        .init(title: "Upper / Lower / Abs", parts: ["upper", "lower", "abs"]),
        .init(title: "Push / Pull / Legs / Abs", parts: ["push", "pull", "legs", "abs"]),
        .init(title: "Full Body / Abs", parts: ["full", "abs"]),
    ]
}

struct GroupTemplate: Identifiable {
    let id: String
    let title: String
    let muscles: Set<String> // empty = show everything
    static let all: [GroupTemplate] = [
        .init(id: "push", title: "Push", muscles: ["chest", "shoulders", "triceps"]),
        .init(id: "pull", title: "Pull", muscles: ["lats", "middle back", "traps", "biceps", "forearms"]),
        .init(id: "legs", title: "Legs", muscles: ["quadriceps", "hamstrings", "glutes", "calves", "adductors", "abductors"]),
        .init(id: "back_bi", title: "Back & Biceps", muscles: ["lats", "middle back", "lower back", "traps", "biceps"]),
        .init(id: "chest_sh_tri", title: "Chest, Shoulders & Triceps", muscles: ["chest", "shoulders", "triceps"]),
        .init(id: "upper", title: "Upper Body", muscles: ["chest", "shoulders", "triceps", "biceps", "lats", "middle back", "traps", "forearms", "neck"]),
        .init(id: "lower", title: "Lower Body", muscles: ["quadriceps", "hamstrings", "glutes", "calves", "adductors", "abductors", "lower back"]),
        .init(id: "abs", title: "Abs", muscles: ["abdominals"]),
        .init(id: "full", title: "Full Body", muscles: []),
    ]
}

/// Plays a video when one is bundled as <exercise id>.mp4. Otherwise blends the start and finish photos.
struct ExerciseDemo: View {
    let exercise: Exercise
    @State var frames: [UIImage] = []

    var body: some View {
        if let url = Bundle.main.url(forResource: exercise.id, withExtension: "mp4") {
            LoopingVideo(url: url).aspectRatio(4 / 3, contentMode: .fit)
        } else if exercise.images.isEmpty {
            ContentUnavailableView("No demonstration yet", systemImage: "figure.strengthtraining.traditional",
                                   description: Text("Follow the steps below."))
        } else {
            TimelineView(.animation) { context in
                // Hold each end of the movement, then ease across to the other.
                let t = context.date.timeIntervalSinceReferenceDate
                let wave = 0.5 - 0.5 * cos(t * 2 * .pi / 2.4)
                let blend = min(1, max(0, (wave - 0.5) * 2.2 + 0.5))
                ZStack {
                    ForEach(Array(frames.enumerated()), id: \.offset) { i, image in
                        Image(uiImage: image).resizable().scaledToFit().opacity(i == 0 ? 1 : blend)
                    }
                }
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }
            .accessibilityLabel("\(exercise.name) demonstration")
            .onAppear {
                frames = exercise.images.compactMap { file in
                    Bundle.main.url(forResource: file, withExtension: nil).flatMap { UIImage(contentsOfFile: $0.path) }
                }
            }
        }
    }
}

struct LoopingVideo: View {
    let url: URL
    @State var player = AVQueuePlayer()
    @State var looper: AVPlayerLooper?

    var body: some View {
        VideoPlayer(player: player)
            .onAppear {
                if looper == nil { looper = AVPlayerLooper(player: player, templateItem: AVPlayerItem(url: url)) }
                player.isMuted = true
                player.play()
            }
            .onDisappear { player.pause() }
    }
}
