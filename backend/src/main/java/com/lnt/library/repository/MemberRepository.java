package com.lnt.library.repository;

import com.lnt.library.model.Member;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface MemberRepository extends JpaRepository<Member, Long> {

    /** q == null returns everything. Matches name, email or membership number. */
    @Query("""
            select m from Member m
            where :q is null
               or lower(m.fullName) like lower(concat('%', :q, '%'))
               or lower(m.email) like lower(concat('%', :q, '%'))
               or lower(m.membershipNumber) like lower(concat('%', :q, '%'))
            order by m.fullName""")
    List<Member> search(String q);

    long countByMemberStatus(Member.Status status);

    /** SELECT ... FOR UPDATE: serialises a member's borrowing-limit check against status changes. Lock order: book, then member. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from Member m where m.memberId = :id")
    Optional<Member> lockById(Long id);
}
