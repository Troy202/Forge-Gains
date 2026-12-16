import SwiftUI

struct WeekView: View {
    @State var selected = Date()
    @State var items: [DayItem] = []
    @State var picking = false

    private var monday: Date { Day.monday(of: selected) }
    private var week: [Date] { (0..<7).map { Day.add($0, to: monday) } }
    private var today: [DayItem] { items.filter { $0.day == Day.key(selected) } }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                header.padding(.vertical, 6)
                IronList {
                    Section(selected.formatted(.dateTime.weekday(.wide).month(.wide).day())) {
                        if today.isEmpty { Text("Rest day. Nothing scheduled.").foregroundStyle(.secondary) }
                        ForEach(today) { item in
                            if let ex = ExerciseLibrary.find(item.exercise_id) {
                                NavigationLink {
                                    ExerciseDetailView(exercise: ex, date: selected)
                                } label: {
                                    LabeledContent {
                                        Text(targetText(sets: item.sets, reps: item.reps, seconds: item.seconds))
                                    } label: {
                                        Text(ex.name)
                                        if !item.label.isEmpty { Text(item.label) }
                                    }
                                }
                            }
                        }
                        .onDelete { offsets in
                            let doomed = offsets.map { today[$0] }
                            Task {
                                for x in doomed { try? await Backend.delete("day_items", id: x.id) }
                                await load()
                            }
                        }
                    }
                    if !today.isEmpty {
                        NavigationLink { WorkoutSessionView(date: selected, items: today) } label: { Label("Start workout", systemImage: "flame.fill").font(Theme.title(16)).foregroundStyle(Theme.brass) }
                    }
                    NavigationLink { LibraryView(date: selected) } label: { Label("Add an exercise to this day", systemImage: "dumbbell.fill").font(Theme.title(16)).foregroundStyle(Theme.brass) }
                }
            }
            .background(Theme.charcoal)
            .navigationTitle(selected.formatted(.dateTime.month(.wide).year()))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                Button("Pick date", systemImage: "calendar") { picking = true }
                Button("Today") { selected = Date() }
            }
            .sheet(isPresented: $picking) {
                DatePicker("Date", selection: $selected, displayedComponents: .date)
                    .datePickerStyle(.graphical).padding().presentationDetents([.medium])
            }
            .task(id: Day.key(monday)) { await load() }
            .onAppear { Task { await load() } }
        }
    }

    private var header: some View {
        HStack(spacing: 4) {
            Button("Previous week", systemImage: "chevron.left") { selected = Day.add(-7, to: selected) }
                .labelStyle(.iconOnly)
            ForEach(week, id: \.self) { date in
                let key = Day.key(date)
                let isSelected = key == Day.key(selected)
                Button { selected = date } label: {
                    VStack(spacing: 2) {
                        Text(date.formatted(.dateTime.weekday(.abbreviated))).font(.caption2)
                        Text(date.formatted(.dateTime.day())).font(.headline)
                        Text(date.formatted(.dateTime.month(.abbreviated))).font(.caption2)
                        Circle().frame(width: 5, height: 5).opacity(items.contains { $0.day == key } ? 1 : 0)
                    }
                    .frame(maxWidth: .infinity).padding(.vertical, 6)
                    .background(isSelected ? Theme.oxblood : .clear, in: RoundedRectangle(cornerRadius: 10))
                }
                .buttonStyle(.plain)
            }
            Button("Next week", systemImage: "chevron.right") { selected = Day.add(7, to: selected) }
                .labelStyle(.iconOnly)
        }
        .padding(.horizontal, 8)
    }

    private func load() async {
        let from = Day.key(monday), to = Day.key(Day.add(6, to: monday))
        if let rows = try? await Backend.days(from: from, to: to) { items = rows }
    }
}
